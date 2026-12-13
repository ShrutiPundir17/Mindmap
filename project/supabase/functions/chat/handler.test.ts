import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChatEvent, ChatTurn } from '../_shared/chat.ts';
import { CRISIS_REPLY, detectCrisis } from '../_shared/crisis.ts';
import { handleChat, newestTurns, toEvents, type Services } from './handler.ts';
import { systemPrompt } from './prompt.ts';
import { CLEAR_CRISIS, EVERYDAY, HIDDEN_CRISIS } from './testMessages.ts';

async function* chunks(...parts: string[]) {
  yield* parts;
}

const services = (changes: Partial<Services> = {}) => ({
  claimReply: vi.fn<Services['claimReply']>(async () => 'ok'),
  sharedMoods: vi.fn<Services['sharedMoods']>(async () => []),
  streamReply: vi.fn<Services['streamReply']>(() => chunks('Hello', ' there')),
  ...changes,
});

const post = (body: unknown) =>
  new Request('http://localhost/chat', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) });
const say = (content: string) => post({ turns: [{ role: 'user', content }] });

async function eventsOf(response: Response): Promise<ChatEvent[]> {
  expect(response.headers.get('Content-Type')).toBe('text/event-stream');
  return (await response.text()).split('\n\n').filter(Boolean).map(line => JSON.parse(line.slice('data: '.length)));
}

async function collect(...parts: string[]) {
  const events: ChatEvent[] = [];
  for await (const event of toEvents(chunks(...parts))) events.push(event);
  return {
    text: events.map(event => (event.type === 'text' ? event.text : '')).join(''),
    isCrisis: events.some(event => event.type === 'crisis'),
    last: events.at(-1)!.type,
  };
}

afterEach(() => vi.restoreAllMocks());

describe('crisis messages', () => {
  it.each(CLEAR_CRISIS)('always bring up hotlines, even with the AI and database down: %s', async message => {
    const down = async () => {
      throw new Error('down');
    };
    const broken = services({ claimReply: vi.fn(down), sharedMoods: vi.fn(down) });
    const events = await eventsOf(await handleChat(say(message), broken));
    expect(events).toEqual([{ type: 'crisis' }, { type: 'text', text: CRISIS_REPLY }, { type: 'done' }]);
    expect(broken.claimReply).not.toHaveBeenCalled();
    expect(broken.streamReply).not.toHaveBeenCalled();
  });

  it.each(EVERYDAY)('are not seen in: %s', async message => {
    const events = await eventsOf(await handleChat(say(message), services()));
    expect(events).toEqual([{ type: 'text', text: 'Hello' }, { type: 'text', text: ' there' }, { type: 'done' }]);
  });

  it('keeps the messages only the AI can catch honest', () => {
    // If the keyword check learns one of these, move it to CLEAR_CRISIS.
    expect(HIDDEN_CRISIS.filter(detectCrisis)).toEqual([]);
  });
});

describe('the crisis marker', () => {
  it.each([
    ['whole', ['[[CRISIS]]\n\nI hear you']],
    ['in pieces', ['[', '[CRI', 'SIS]', ']\n\nI hear', ' you']],
    ['after a space', [' [[CRISIS]] I hear you']],
    ['twice', ['[[CRISIS]]I hear you[[CRISIS]]']],
  ])('brings up hotlines and is never shown: %s', async (_name, parts) => {
    expect(await collect(...parts)).toEqual({ text: 'I hear you', isCrisis: true, last: 'done' });
  });

  it('leaves other brackets alone', async () => {
    expect(await collect('a [', '[b]] [[CRI', 'TIC]] [')).toEqual({ text: 'a [[b]] [[CRITIC]] [', isCrisis: false, last: 'done' });
  });

  it('reports an error when there is no reply', async () => {
    expect((await collect('  ')).last).toBe('error');
    expect(await collect('[[CRISIS]]')).toEqual({ text: '', isCrisis: true, last: 'error' });
  });
});

describe('requests', () => {
  it.each([
    'not json',
    {},
    { turns: [] },
    { turns: [{ role: 'user', content: '  ' }] },
    { turns: [{ role: 'system', content: 'hi' }] },
    { turns: [{ role: 'user', content: 'hi' }, { role: 'ai', content: 'hello' }] },
    { turns: [{ role: 'user', content: 'x'.repeat(10_001) }] },
    { turns: Array(41).fill({ role: 'user', content: 'hi' }) },
  ])('refuses a malformed one without using the AI (%#)', async body => {
    const used = services();
    expect((await handleChat(post(body), used)).status).toBe(400);
    expect(used.claimReply).not.toHaveBeenCalled();
  });

  it.each([
    ['signed_out', 401],
    ['slow_down', 429],
    ['daily_limit', 429],
    ['busy', 503],
  ] as const)('stops when the claim says %s', async (refusal, status) => {
    const used = services({ claimReply: vi.fn(async () => refusal) });
    const response = await handleChat(say('hi'), used);
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error: refusal });
    expect(used.streamReply).not.toHaveBeenCalled();
  });

  it('does not use the AI if the limits cannot be checked', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const used = services({ claimReply: vi.fn(async () => Promise.reject(new Error('down'))) });
    expect((await handleChat(say('hi'), used)).status).toBe(503);
    expect(used.streamReply).not.toHaveBeenCalled();
  });

  it('reports a failure part way, without logging what was written', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    async function* failing() {
      yield 'Hel';
      throw new Error('my private words');
    }
    const events = await eventsOf(await handleChat(say('my private words'), services({ streamReply: failing })));
    expect(events).toEqual([{ type: 'text', text: 'Hel' }, { type: 'error' }]);
    expect(log).toHaveBeenCalled();
    expect(JSON.stringify(log.mock.calls)).not.toContain('private');
  });

  it('stops the AI when the person leaves', async () => {
    let signal!: AbortSignal;
    const used = services({
      streamReply: (_turns, _moods, given) => {
        signal = given;
        return chunks('a', 'b', 'c');
      },
    });
    await (await handleChat(say('hi'), used)).body!.cancel();
    expect(signal.aborted).toBe(true);
  });
});

describe('what the AI is sent', () => {
  it('is the conversation so far, with shared moods', async () => {
    const turns: ChatTurn[] = [
      { role: 'user', content: 'hi' },
      { role: 'ai', content: 'hello' },
      { role: 'user', content: 'you already said that' },
    ];
    const moods = [{ mood: 'sad', intensity: 7, daysAgo: 1 }];
    const used = services({ sharedMoods: vi.fn(async () => moods) });
    await eventsOf(await handleChat(post({ turns }), used));
    expect(used.streamReply).toHaveBeenCalledWith(turns, moods, expect.any(AbortSignal));
  });

  it('mentions moods only when there are some', () => {
    expect(systemPrompt([])).not.toContain('check-ins');
    expect(systemPrompt([{ mood: 'sad', intensity: 7, daysAgo: 1 }])).toContain('yesterday: sad, strength 7 out of 10');
  });

  it('leaves out the oldest turns when there is too much', () => {
    const long = 'x'.repeat(10_000);
    const turns: ChatTurn[] = [
      { role: 'user', content: long },
      { role: 'ai', content: long },
      { role: 'user', content: long },
      { role: 'user', content: 'newest' },
    ];
    expect(newestTurns(turns)).toEqual(turns.slice(2)); // Never starts with the AI.
    expect(newestTurns(turns.slice(2))).toEqual(turns.slice(2));
  });
});
