import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeEach, describe, expect, it } from 'vitest';

const migration = readFileSync('supabase/migrations/20261213000000_initial_schema.sql', 'utf8');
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
  await db.exec(migration);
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
    expect(rows.map(r => r.relname).sort()).toEqual([...TABLES].sort());
    expect(all.rows).toHaveLength(TABLES.length);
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
