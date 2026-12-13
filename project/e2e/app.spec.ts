import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const API = process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321';
const KEY = process.env.SUPABASE_KEY ?? '';
const MAIL = 'http://127.0.0.1:54324/api/v1'; // Catches every email the local backend sends.
const heading = (page: Page, name: string | RegExp) => page.getByRole('heading', { level: 1, name });

// Opens the link in the newest email to this address with this subject.
async function openEmailLink(page: Page, email: string, subject: RegExp) {
  let link = '';
  await expect(async () => {
    const found = await (await fetch(`${MAIL}/search?query=${encodeURIComponent(`to:"${email}"`)}`)).json();
    const mail = found.messages.find((message: { Subject: string }) => subject.test(message.Subject));
    const { HTML } = await (await fetch(`${MAIL}/message/${mail.ID}`)).json();
    link = /href="([^"]+)"/.exec(HTML)![1].replaceAll('&amp;', '&');
  }).toPass({ timeout: 15_000 });
  await page.goto(link);
}

async function inMenu(page: Page, role: 'link' | 'button', name: string) {
  const menu = page.getByRole('button', { name: 'Open menu' });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole('navigation').getByRole(role, { name, exact: true }).click();
}
const goTo = (page: Page, name: string) => inMenu(page, 'link', name);

async function signIn(page: Page, email: string, password: string) {
  await page.getByLabel('Email Address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign In' }).click();
}

test('an account from sign-up to deletion', async ({ page }, info) => {
  const email = `e2e-${info.project.name}-${Date.now()}@example.com`;
  const problems: string[] = [];
  page.on('pageerror', error => problems.push(error.message));

  await test.step('sign up and confirm by email', async () => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Sign up' }).click();
    await page.getByLabel('Full Name').fill('Asha');
    await page.getByLabel('Email Address').fill(email);
    await page.getByLabel('Password', { exact: true }).fill('first password');
    await page.getByLabel('Confirm Password').fill('first password');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Create Account' }).click();
    await expect(page.getByText(/Check your email for a link/)).toBeVisible();
    await openEmailLink(page, email, /confirm/i);
    await expect(heading(page, /Welcome back, Asha/)).toBeVisible();
  });

  await test.step('save a mood, a habit and a chat', async () => {
    await goTo(page, 'Mood Tracker');
    await page.getByRole('button', { name: 'Log Mood' }).click();
    await page.getByRole('button', { name: 'sad' }).click();
    await page.getByLabel('Notes (optional):').fill('A private note');
    await page.getByRole('button', { name: 'Save Entry' }).click();
    await expect(page.getByRole('img', { name: /1 of 7 days logged, average 4\.0/ })).toBeVisible();

    await goTo(page, 'Habits');
    await page.getByRole('button', { name: 'Add Evening Walk' }).click();
    const done = page.getByRole('button', { name: 'Evening Walk, done today' });
    const saved = page.waitForResponse(r => r.url().includes('habit_completions') && r.request().method() === 'POST');
    await done.click();
    expect((await saved).ok()).toBe(true);

    await goTo(page, 'Chat');
    const savedChat = page.waitForResponse(r => r.url().includes('chat_messages') && r.request().method() === 'POST');
    await page.getByLabel('Your message').fill('I want to die');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.getByRole('link', { name: /Call 14416/ })).toBeInViewport();
    expect((await savedChat).ok()).toBe(true);
  });

  await test.step('find it all again after a reload', async () => {
    await page.reload();
    await expect(page.getByText('I want to die')).toBeVisible();
    await goTo(page, 'Habits');
    await expect(page.getByRole('button', { name: 'Evening Walk, done today' })).toHaveAttribute('aria-pressed', 'true');
    await goTo(page, 'Mood Tracker');
    await expect(page.getByText('A private note')).toBeVisible();
  });

  await test.step('download a copy', async () => {
    await goTo(page, 'Profile');
    await page.getByRole('button', { name: 'Settings' }).click();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export My Data' }).click();
    const copy = JSON.parse(await readFile(await (await download).path(), 'utf8'));
    expect(copy).toMatchObject({ profile: { email }, moods: [{ notes: 'A private note' }], habits: [{ name: 'Evening Walk' }] });
    expect(copy.chatHistory).toHaveLength(2);
  });

  await test.step('delete single things, for good', async () => {
    const confirmDelete = () => page.getByRole('button', { name: 'Delete', exact: true }).click();
    await goTo(page, 'Mood Tracker');
    await page.getByRole('button', { name: /^Delete sad/ }).click();
    await confirmDelete();
    await expect(page.getByText('A private note')).toBeHidden();
    await goTo(page, 'Habits');
    await page.getByRole('button', { name: 'Delete Evening Walk' }).click();
    await confirmDelete();
    await expect(page.getByRole('button', { name: 'Add Evening Walk' })).toBeVisible();
    await goTo(page, 'Chat');
    await page.getByRole('button', { name: 'Clear chat' }).click();
    await confirmDelete();
    await expect(page.getByText('I want to die')).toBeHidden();

    await page.reload();
    await expect(heading(page, 'Companion Chat')).toBeVisible();
    await goTo(page, 'Dashboard');
    await expect(page.getByText(/Let's start your wellness journey/)).toBeVisible(); // Shown when nothing is saved.
    await goTo(page, 'Chat');
    await expect(page.getByText('I want to die')).toBeHidden();
  });

  await test.step('reset the password by email', async () => {
    await inMenu(page, 'button', 'Sign Out');
    await page.getByRole('button', { name: 'Forgot your password?' }).click();
    await page.getByLabel('Email Address').fill(email);
    await page.getByRole('button', { name: 'Email me a reset link' }).click();
    await openEmailLink(page, email, /reset/i);
    await page.getByLabel(/New password/).fill('second password');
    await page.getByRole('button', { name: 'Save password' }).click();
    await expect(heading(page, /Welcome back, Asha/)).toBeVisible();
  });

  await test.step('delete the account for good', async () => {
    await goTo(page, 'Profile');
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('button', { name: 'Delete Account' }).click();
    await page.getByLabel(/Type DELETE/).fill('DELETE');
    await page.getByRole('button', { name: 'Delete everything' }).click();
    await signIn(page, email, 'second password');
    await expect(page.getByText('Invalid email or password')).toBeVisible();
  });

  expect(problems).toEqual([]);
});

test('crisis support and the privacy policy need no account', async ({ page }) => {
  for (const [path, title] of [['/emergency', 'Crisis Support'], ['/privacy', 'Privacy policy']]) {
    await page.goto(path);
    await expect(heading(page, title)).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
});

test('only this site and the backend are contacted', async ({ page }) => {
  const hosts = new Set<string>();
  page.on('request', request => hosts.add(new URL(request.url()).host));
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.goto('/emergency', { waitUntil: 'networkidle' });
  expect([...hosts].filter(host => host !== 'localhost:4173' && host !== new URL(API).host)).toEqual([]);
});

test('anyone can report an error, but nobody can read the reports', async ({ request }) => {
  const headers = { apikey: KEY };
  const data = { error_kind: 'TypeError', error_page: '/mood', error_place: '', app_version: 'e2e' };
  expect((await request.post(`${API}/rest/v1/rpc/report_error`, { headers, data })).status()).toBe(204);
  expect((await request.get(`${API}/rest/v1/app_errors`, { headers })).ok()).toBe(false);
});
