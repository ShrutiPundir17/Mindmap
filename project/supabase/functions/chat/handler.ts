import { MAX_TURN_LENGTH, MAX_TURNS, type ChatEvent, type ChatRefusal, type ChatTurn } from '../_shared/chat.ts';
import { CRISIS_REPLY, detectCrisis } from '../_shared/crisis.ts';
import { CRISIS_MARKER, type Mood } from './prompt.ts';

// Everything the handler needs from outside, so tests can replace it.
export interface Services {
  // Counts this message against the limits. 'ok' means go ahead.
  claimReply: () => Promise<'ok' | ChatRefusal>;
  // Empty unless the person chose to share their moods.
  sharedMoods: () => Promise<Mood[]>;
  streamReply: (turns: ChatTurn[], moods: Mood[], signal: AbortSignal) => AsyncIterable<string>;
}

// Signing in is checked with a token, not cookies, so any site may call this.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const STATUS: Record<ChatRefusal, number> = {
  bad_request: 400,
  signed_out: 401,
  slow_down: 429,
  daily_limit: 429,
  busy: 503,
  unavailable: 503,
};

const refuse = (error: ChatRefusal) => Response.json({ error }, { status: STATUS[error], headers: CORS });

// The longest conversation sent to the AI, in characters. Older turns are left out.
const MAX_CONVERSATION = 30_000;

// Never logs what anyone wrote, only what kind of failure it was.
function logFailure(step: string, error: unknown) {
  const { name, status, code } = error as { name?: string; status?: number; code?: string };
  console.error(`${step} failed:`, name ?? '', status ?? '', code ?? '');
}

function readTurns(body: unknown): ChatTurn[] | null {
  const turns = (body as { turns?: unknown } | null)?.turns;
  if (!Array.isArray(turns) || turns.length === 0 || turns.length > MAX_TURNS) return null;
  const isValid = turns.every(
    turn =>
      (turn?.role === 'user' || turn?.role === 'ai') &&
      typeof turn.content === 'string' &&
      turn.content.trim() !== '' &&
      turn.content.length <= MAX_TURN_LENGTH
  );
  return isValid && turns.at(-1).role === 'user' ? turns : null;
}

// Keeps the newest turns that fit, starting with something the person said.
export function newestTurns(turns: ChatTurn[]): ChatTurn[] {
  let start = turns.length - 1;
  let length = turns[start].content.length;
  while (start > 0 && length + turns[start - 1].content.length <= MAX_CONVERSATION) {
    start -= 1;
    length += turns[start].content.length;
  }
  while (turns[start].role === 'ai') start += 1;
  return turns.slice(start);
}

// Turns the AI's text into events, replacing each crisis marker with a 'crisis'
// event. The marker can arrive in pieces, so a possible start of one is held back.
export async function* toEvents(chunks: AsyncIterable<string>): AsyncGenerator<ChatEvent> {
  let held = '';
  let hasText = false;

  function* text(value: string): Generator<ChatEvent> {
    const shown = hasText ? value : value.trimStart();
    if (!shown) return;
    hasText = true;
    yield { type: 'text', text: shown };
  }

  for await (const chunk of chunks) {
    held += chunk;
    for (let at = held.indexOf(CRISIS_MARKER); at !== -1; at = held.indexOf(CRISIS_MARKER)) {
      yield* text(held.slice(0, at));
      yield { type: 'crisis' };
      held = held.slice(at + CRISIS_MARKER.length);
    }
    let keep = Math.min(held.length, CRISIS_MARKER.length - 1);
    while (!CRISIS_MARKER.startsWith(held.slice(held.length - keep))) keep -= 1;
    yield* text(held.slice(0, held.length - keep));
    held = held.slice(held.length - keep);
  }
  yield* text(held);
  yield hasText ? { type: 'done' } : { type: 'error' };
}

async function* crisisEvents(): AsyncGenerator<ChatEvent> {
  yield { type: 'crisis' };
  yield { type: 'text', text: CRISIS_REPLY };
  yield { type: 'done' };
}

function streamEvents(events: AsyncGenerator<ChatEvent>, onCancel?: () => void): Response {
  const encoder = new TextEncoder();
  const encode = (event: ChatEvent) => encoder.encode(`data: ${JSON.stringify(event)}\n\n`);
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { value, done } = await events.next();
        if (done) controller.close();
        else controller.enqueue(encode(value));
      } catch (error) {
        logFailure('Reply', error);
        controller.enqueue(encode({ type: 'error' }));
        controller.close();
      }
    },
    cancel: onCancel,
  });
  return new Response(body, {
    headers: { ...CORS, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
  });
}

export async function handleChat(request: Request, services: Services): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (request.method !== 'POST') return refuse('bad_request');

  const turns = readTurns(await request.json().catch(() => null));
  if (!turns) return refuse('bad_request');

  // Always first: no limit, sign-in problem or AI failure may hide the hotlines.
  if (detectCrisis(turns.at(-1)!.content)) return streamEvents(crisisEvents());

  try {
    const claim = await services.claimReply();
    if (claim !== 'ok') return refuse(claim);
  } catch (error) {
    logFailure('Limit check', error);
    return refuse('unavailable');
  }

  const moods = await services.sharedMoods().catch(error => {
    logFailure('Reading moods', error);
    return [];
  });

  // Stops the AI, and the cost, when the person leaves.
  const abort = new AbortController();
  return streamEvents(toEvents(services.streamReply(newestTurns(turns), moods, abort.signal)), () => abort.abort());
}
