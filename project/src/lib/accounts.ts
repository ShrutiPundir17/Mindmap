// Temporary: accounts live in this browser until Phase 2 replaces them with a
// real backend. Passwords are stored only as salted PBKDF2 hashes.
const ACCOUNTS_KEY = 'mindmate_accounts';
const ITERATIONS = 310_000;

export interface User {
  id: string;
  email: string;
  name: string;
  avatar: string;
  joinedDate: Date;
}

type SavedUser = Omit<User, 'joinedDate'> & { joinedDate: string };

interface Account {
  user: SavedUser;
  salt: string;
  hash: string;
}

// Dates are saved as strings, so they must be turned back into Date objects.
export function parseUser(json: string): User {
  const saved = JSON.parse(json) as SavedUser;
  const joinedDate = new Date(saved.joinedDate);
  if (!saved.id || Number.isNaN(joinedDate.getTime())) throw new Error('Invalid saved user');
  return { ...saved, joinedDate };
}

function readAccounts(): Record<string, Account> {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) ?? '{}');
  } catch {
    return {};
  }
}

const toHex = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');

async function hashPassword(password: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: ITERATIONS },
    key,
    256
  );
  return toHex(new Uint8Array(bits));
}

export async function createAccount(email: string, password: string, name: string): Promise<User> {
  const key = email.trim().toLowerCase();
  if (readAccounts()[key]) throw new Error('An account with this email already exists');

  const user: User = { id: crypto.randomUUID(), email: key, name: name.trim(), avatar: '👤', joinedDate: new Date() };
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  const hash = await hashPassword(password, salt);
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify({ ...readAccounts(), [key]: { user, salt, hash } }));
  return user;
}

export async function checkLogin(email: string, password: string): Promise<User> {
  const account: Account | undefined = readAccounts()[email.trim().toLowerCase()];
  if (!account || (await hashPassword(password, account.salt)) !== account.hash) {
    throw new Error('Invalid email or password');
  }
  return parseUser(JSON.stringify(account.user));
}
