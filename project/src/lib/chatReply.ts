import { MAX_TURNS, type ChatEvent, type ChatTurn } from '../../supabase/functions/_shared/chat';
import type { ChatMessage } from './types';

export interface ChatReply {
  content: string;
  isCrisis: boolean;
}

// The last 20 to 39 messages. Dropping old ones 20 at a time keeps the start the
// same between messages, which lets the AI service reuse it and costs less.
export function recentTurns(conversation: ChatMessage[]): ChatTurn[] {
  const step = MAX_TURNS / 2;
  const start = Math.max(0, Math.floor(conversation.length / step) * step - step);
  return conversation.slice(start).map(({ type, content }) => ({ role: type, content }));
}

async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<ChatEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let unread = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    const events = (unread + decoder.decode(value, { stream: true })).split('\n\n');
    unread = events.pop()!;
    for (const event of events) yield JSON.parse(event.slice('data: '.length));
  }
}

// Puts a streamed reply together, reporting it as it grows. Resolves to null if
// the stream reports an error or stops before the reply is complete.
export async function readReply(
  body: ReadableStream<Uint8Array>,
  onProgress: (partial: ChatReply) => void
): Promise<ChatReply | null> {
  let reply: ChatReply = { content: '', isCrisis: false };
  for await (const event of readEvents(body)) {
    if (event.type === 'done') return { ...reply, content: reply.content.trimEnd() };
    if (event.type === 'error') return null;
    reply = event.type === 'crisis' ? { ...reply, isCrisis: true } : { ...reply, content: reply.content + event.text };
    onProgress(reply);
  }
  return null;
}
