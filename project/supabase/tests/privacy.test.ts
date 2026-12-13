import { readdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeEach, describe, expect, it } from 'vitest';

// In order, as they are applied to the real database.
const migrations = readdirSync('supabase/migrations').sort().map(file => readFileSync(`supabase/migrations/${file}`, 'utf8'));
const ASHA = '00000000-0000-4000-8000-00000000000a';
const BEN = '00000000-0000-4000-8000-00000000000b';
const TABLES = ['profiles', 'moods', 'habits', 'habit_completions', 'chat_messages'];

let db: PGlite;

// The parts of Supabase the migration relies on, including its permissive
// default of granting every new public table to both API roles.
const SUPABASE_STUB = `
  create role anon; create role authenticated;
  create schema auth;
  create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`;

// Runs one statement the way the API would for this person (null = signed out).
async function as(user: string | null, sql: string) {
  return db.transaction(async tx => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [user ?? '']);
    await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`);
    return tx.query<Record<string, unknown>>(sql);
  });
}

beforeEach(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  for (const migration of migrations) await db.exec(migration);
  await db.query(`insert into auth.users values ($1, '{"name":"Asha"}'), ($2, '{}')`, [ASHA, BEN]);
  await as(ASHA, `insert into moods (mood, intensity, notes) values ('sad', 7, 'private')`);
  await as(ASHA, `insert into habits (id, name, category) values ('${ASHA}', 'Walk', 'exercise')`);
  await as(ASHA, `insert into habit_completions (habit_id, day) values ('${ASHA}', '2026-12-13')`);
  await as(ASHA, `insert into chat_messages (role, content) values ('user', 'private')`);
}, 30_000);

describe('privacy rules', () => {
  it('are switched on for every public table', async () => {
    const { rows } = await db.query<{ relname: string }>(
      `select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and relrowsecurity`
    );
    const all = await db.query(`select 1 from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'`);
    expect(rows.map(r => r.relname).sort()).toEqual([...TABLES, 'app_errors'].sort());
    expect(all.rows).toHaveLength(TABLES.length + 1);
  });

  it.each(TABLES)('%s: owner sees their row, others do not, signed-out is refused', async table => {
    const key = table === 'profiles' ? 'id' : 'user_id';
    expect((await as(ASHA, `select * from ${table}`)).rows).toHaveLength(1);
    expect((await as(BEN, `select * from ${table} where ${key} = '${ASHA}'`)).rows).toHaveLength(0);
    await expect(as(null, `select * from ${table}`)).rejects.toThrow(/permission denied/);
  });

  it.each(['moods', 'habits', 'habit_completions', 'chat_messages'])("%s: cannot delete someone else's rows", async table => {
    await as(BEN, `delete from ${table}`);
    expect((await as(ASHA, `select * from ${table}`)).rows).toHaveLength(1);
  });

  it('cannot write rows as someone else', async () => {
    await expect(as(BEN, `insert into moods (user_id, mood, intensity) values ('${ASHA}', 'sad', 1)`)).rejects.toThrow(/row-level security/);
    await expect(as(BEN, `insert into chat_messages (user_id, role, content) values ('${ASHA}', 'ai', 'x')`)).rejects.toThrow(/row-level security/);
    await expect(as(BEN, `insert into habit_completions (habit_id, day) values ('${ASHA}', '2026-12-14')`)).rejects.toThrow(/foreign key/);
  });

  it("can only edit one's own name and avatar", async () => {
    await as(BEN, `update profiles set name = 'hacked'`);
    expect((await as(ASHA, `select name from profiles`)).rows).toEqual([{ name: 'Asha' }]);
    expect((await as(BEN, `select name from profiles`)).rows).toEqual([{ name: 'hacked' }]);
    await expect(as(BEN, `update profiles set id = '${ASHA}'`)).rejects.toThrow(/permission denied/);
  });
});

// The app saves with "on conflict do nothing", so a repeated save must be harmless.
describe('saving the same thing twice', () => {
  it.each([
    ['moods', `insert into moods (id, mood, intensity) values ('${BEN}', 'happy', 5) on conflict (id) do nothing`],
    ['habits', `insert into habits (id, name, category) values ('${BEN}', 'Read', 'learning') on conflict (id) do nothing`],
    ['chat_messages', `insert into chat_messages (id, role, content) values ('${BEN}', 'user', 'hi') on conflict (id) do nothing`],
  ])('%s', async (table, sql) => {
    await as(BEN, sql);
    await as(BEN, sql);
    expect((await as(BEN, `select * from ${table}`)).rows).toHaveLength(1);
  });

  it('habit_completions', async () => {
    const tick = `insert into habit_completions (habit_id, day) values ('${ASHA}', '2026-12-13') on conflict (habit_id, day) do nothing`;
    await as(ASHA, tick);
    expect((await as(ASHA, `select * from habit_completions`)).rows).toHaveLength(1);
  });
});

describe('accounts', () => {
  it('creates a profile even when no name was given', async () => {
    expect((await as(BEN, `select name from profiles`)).rows).toEqual([{ name: 'Friend' }]);
  });

  it('deletes only the caller, with all their data', async () => {
    await as(BEN, `insert into moods (mood, intensity) values ('happy', 5)`);
    await as(ASHA, `select delete_my_account()`);
    for (const table of TABLES) {
      const key = table === 'profiles' ? 'id' : 'user_id';
      expect((await db.query(`select 1 from ${table} where ${key} = $1`, [ASHA])).rows).toHaveLength(0);
    }
    expect((await as(BEN, `select * from moods`)).rows).toHaveLength(1);
    expect((await db.query(`select id from auth.users`)).rows).toEqual([{ id: BEN }]);
  });

  it('refuses account deletion when signed out', async () => {
    await expect(as(null, `select delete_my_account()`)).rejects.toThrow(/permission denied/);
  });
});

describe('error counts', () => {
  const report = (kind: string, { page = '/mood', place = 'index-aB_3.js:1:2345', version = 'abc1234' } = {}) =>
    as(null, `select report_error('${kind}', '${page}', '${place}', '${version}')`);
  const saved = async () => (await db.query<Record<string, unknown>>('select * from app_errors order by kind')).rows;

  it('adds up the same error, signed in or not', async () => {
    await report('TypeError');
    await as(ASHA, `select report_error('TypeError', '/mood', 'index-aB_3.js:1:2345', 'abc1234')`);
    expect(await saved()).toMatchObject([{ kind: 'TypeError', page: '/mood', place: 'index-aB_3.js:1:2345' }]);
    expect(Number((await saved())[0].count)).toBe(2);
  });

  it('refuses anything that could be something a person wrote', async () => {
    await report('I feel sad');
    await report('TypeError', { page: '/mood?note=sad' });
    await report('TypeError', { place: 'my notes' });
    await report('TypeError', { version: 'asha@example.com' });
    await as(null, `select report_error(null, '/mood', '', 'abc')`);
    expect(await saved()).toEqual([]);
  });

  it('cannot fill the database, and forgets after 90 days', async () => {
    await db.exec(`insert into app_errors (day, kind, page, place, version) values (current_date - 91, 'Old', '/', '', 'a')`);
    await db.exec(`insert into app_errors (kind, page, place, version) select 'E' || n, '/', '', 'a' from generate_series(1, 200) n`);
    await report('OneTooMany');
    expect(await saved()).toHaveLength(200);
    expect((await saved()).some(({ kind }) => kind === 'Old' || kind === 'OneTooMany')).toBe(false);
  });

  it.each([null, ASHA])('cannot be read or written directly (%s)', async user => {
    await expect(as(user, 'select * from app_errors')).rejects.toThrow(/permission denied/);
    await expect(as(user, `insert into app_errors (kind, page, place, version) values ('x', '/', '', 'a')`)).rejects.toThrow(/permission denied/);
  });
});
