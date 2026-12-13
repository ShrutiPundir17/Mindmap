import { describe, expect, it, vi } from 'vitest';
import { readReply, recentTurns } from './chatReply';
import type { ChatMessage } from './types';

function streamOf(...parts: string[]) {
  const bytes = new TextEncoder().encode(parts.join(''));
  return new ReadableStream<Uint8Array>({
    start(controller) {
      // One byte at a time: the network can split a message anywhere, even inside an emoji.
      for (const byte of bytes) controller.enqueue(new Uint8Array([byte]));
      controller.close();
    },
  });
}
const event = (value: object) => `data: ${JSON.stringify(value)}\n\n`;

describe('readReply', () => {
  it('puts the pieces together', async () => {
    const onProgress = vi.fn();
    const body = streamOf(
      event({ type: 'crisis' }), event({ type: 'text', text: 'Hi 🌸\n\n' }), event({ type: 'text', text: 'there ' }), event({ type: 'done' })
    );
    expect(await readReply(body, onProgress)).toEqual({ content: 'Hi 🌸\n\nthere', isCrisis: true });
    expect(onProgress.mock.calls[0][0]).toEqual({ content: '', isCrisis: true });
  });

  it('does not treat a cut-off reply as finished', async () => {
    const text = event({ type: 'text', text: 'Hi' });
    expect(await readReply(streamOf(text), () => {})).toBeNull();
    expect(await readReply(streamOf(text, event({ type: 'error' })), () => {})).toBeNull();
  });
});

describe('recentTurns', () => {
  const conversation = (length: number) =>
    Array.from({ length }, (_, i): ChatMessage => ({ id: `${i}`, type: 'user', content: `${i}`, timestamp: new Date() }));

  it.each([[1, 0], [39, 0], [40, 20], [59, 20], [60, 40]])('of %i messages starts at number %i', (length, start) => {
    const turns = recentTurns(conversation(length));
    expect(turns[0].content).toBe(`${start}`);
    expect(turns.at(-1)!.content).toBe(`${length - 1}`);
    expect(turns.length).toBeLessThanOrEqual(40);
  });
});
