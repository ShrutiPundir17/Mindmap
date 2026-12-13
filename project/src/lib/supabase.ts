import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

// Email links put their result in the URL, and createClient clears it, so read it first.
const linkParams = new URLSearchParams(window.location.hash.slice(1));
export const openedFromPasswordReset = linkParams.get('type') === 'recovery';
export const emailLinkFailed = linkParams.has('error_code');

// Both values are public by design: row-level security is what protects the data.
// Never put a secret or service_role key here.
export const supabase = createClient<Database>(
  import.meta.env.VITE_SUPABASE_URL ?? 'https://fqgkmhbbjhebivobierk.supabase.co',
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_9HH51Fz1PkjP_mIMXCGvwg_RWHzOKVQ'
);
