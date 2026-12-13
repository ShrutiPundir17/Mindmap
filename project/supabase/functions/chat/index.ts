// The AI chat. Runs on Supabase, so the Claude key never reaches a browser.
//
// Deploy with `npm run deploy:chat`. Supabase's own token check is switched off
// there because it does not support this project's signing keys; claim_ai_reply
// does the checking instead, and refuses anyone who is not signed in.
import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';
import { handleChat } from './handler.ts';
import { streamReply } from './reply.ts';

declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (request: Request) => Promise<Response>): void;
};

const DAY = 24 * 60 * 60 * 1000;
const MOOD_DAYS = 14;
const MAX_MOODS = 14;

const anthropic = new Anthropic({
  apiKey: Deno.env.get('ANTHROPIC_API_KEY') ?? null,
  timeout: 45_000,
  maxRetries: 1,
});

Deno.serve(request => {
  // Acts as the person who sent the message, so the database's privacy rules apply.
  // Made only when needed: it throws without an apikey, which a browser's
  // preflight check does not send, and hotlines must not depend on it either.
  const connect = () => createClient(Deno.env.get('SUPABASE_URL')!, request.headers.get('apikey') ?? '', {
    global: { headers: { Authorization: request.headers.get('Authorization') ?? '' } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return handleChat(request, {
    async claimReply() {
      const { data, error, status } = await connect().rpc('claim_ai_reply');
      if (status === 401 || status === 403) return 'signed_out';
      if (error) throw error;
      return data;
    },

    async sharedMoods() {
      const supabase = connect();
      const profile = await supabase.from('profiles').select('share_moods_with_ai').single();
      if (profile.error) throw profile.error;
      if (!profile.data.share_moods_with_ai) return [];

      const { data, error } = await supabase
        .from('moods')
        .select('mood, intensity, created_at') // Never the notes.
        .gte('created_at', new Date(Date.now() - MOOD_DAYS * DAY).toISOString())
        .order('created_at', { ascending: false })
        .limit(MAX_MOODS);
      if (error) throw error;
      return data.map(({ mood, intensity, created_at }) => ({
        mood,
        intensity,
        daysAgo: Math.max(0, Math.floor((Date.now() - Date.parse(created_at)) / DAY)),
      }));
    },

    streamReply: (turns, moods, signal) => streamReply(anthropic, turns, moods, signal),
  });
});
