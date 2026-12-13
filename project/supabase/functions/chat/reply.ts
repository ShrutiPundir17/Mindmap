import type Anthropic from '@anthropic-ai/sdk';
import { type ChatTurn } from '../_shared/chat.ts';
import { systemPrompt, type Mood } from './prompt.ts';

// Streams the text of one reply. Throws if the AI fails or declines to answer.
export async function* streamReply(
  client: Anthropic,
  turns: ChatTurn[],
  moods: Mood[],
  signal?: AbortSignal
): AsyncGenerator<string> {
  const stream = client.beta.messages.stream(
    {
      model: 'claude-opus-5-5',
      max_tokens: 4000, // Includes the AI's private thinking. Replies are far shorter.
      output_config: { effort: 'low' }, // Quick replies matter more here than deep reasoning.
      cache_control: { type: 'ephemeral' }, // Rereading the conversation so far costs far less.
      system: systemPrompt(moods),
      messages: turns.map(({ role, content }) => ({ role: role === 'ai' ? 'assistant' : 'user', content })),
      // If a safety filter wrongly declines, another Claude model answers instead.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    },
    { signal }
  );
  for await (const event of stream) {
    if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') yield event.delta.text;
  }
  const { stop_reason } = await stream.finalMessage();
  if (stop_reason === 'refusal') throw new Error('The AI declined to reply');
}
