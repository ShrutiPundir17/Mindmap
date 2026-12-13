import { useEffect, useRef, useState } from 'react';
import { CRISIS_REPLY, detectCrisis } from '../../supabase/functions/_shared/crisis';
import * as backend from '../lib/backend';
import type { ChatReply } from '../lib/chatReply';
import type { ChatMessage } from '../lib/types';

const CRISIS: ChatReply = { content: CRISIS_REPLY, isCrisis: true };

// Always later than the message it answers, so saved chats keep their order.
const answer = (message: ChatMessage, reply: ChatReply): ChatMessage => ({
  ...reply,
  id: crypto.randomUUID(),
  type: 'ai',
  timestamp: new Date(Math.max(Date.now(), message.timestamp.getTime() + 1)),
});

// The conversation with the AI. It lives above the pages, so a reply keeps
// arriving while the person looks at another page, and stops if they sign out.
export function useChat(history: ChatMessage[], addMessages: (messages: ChatMessage[]) => Promise<void>) {
  const [reply, setReply] = useState<ChatReply | null>(null); // The one arriving now.
  const [failure, setFailure] = useState<string | null>(null); // Why the last message got no reply.
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  const requestReply = async (conversation: ChatMessage[]) => {
    const controller = new AbortController();
    request.current = controller;
    let latest: ChatReply = { content: '', isCrisis: false };
    let problem: string | null = null;
    setFailure(null);
    setReply(latest);
    try {
      latest = await backend.fetchReply(
        conversation,
        partial => {
          latest = partial;
          setReply(partial);
        },
        controller.signal
      );
    } catch (error) {
      // Once hotlines have been shown they must stay.
      if (latest.isCrisis) latest = CRISIS;
      else problem = (error as Error).message;
    }
    if (controller.signal.aborted) return;
    request.current = null;
    setReply(null);
    setFailure(problem);
    if (!problem) await addMessages([answer(conversation.at(-1)!, latest)]);
  };

  const sendMessage = async (content: string) => {
    if (request.current) return;
    const message: ChatMessage = { id: crypto.randomUUID(), type: 'user', content, timestamp: new Date() };
    if (detectCrisis(content)) {
      // Hotlines appear straight away and never depend on the server or the AI.
      setFailure(null);
      await addMessages([message, answer(message, CRISIS)]);
      return;
    }
    void addMessages([message]);
    await requestReply([...history, message]);
  };

  const retryReply = async () => {
    if (!request.current && history.at(-1)?.type === 'user') await requestReply(history);
  };

  return { reply, failure, sendMessage, retryReply };
}
