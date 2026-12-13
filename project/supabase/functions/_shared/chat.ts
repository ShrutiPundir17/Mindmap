// What the app and the chat function say to each other.

export interface ChatTurn {
  role: 'user' | 'ai';
  content: string;
}

// A reply arrives as a stream of these. It is complete only once 'done' arrives.
export type ChatEvent =
  | { type: 'text'; text: string }
  | { type: 'crisis' } // Show the crisis hotlines with this reply.
  | { type: 'done' }
  | { type: 'error' };

// Why no reply was started. Sent as JSON: { error: ChatRefusal }.
export type ChatRefusal = 'signed_out' | 'slow_down' | 'daily_limit' | 'busy' | 'bad_request' | 'unavailable';

export const MAX_TURNS = 40;
export const MAX_TURN_LENGTH = 10_000; // Matches the chat_messages table.
