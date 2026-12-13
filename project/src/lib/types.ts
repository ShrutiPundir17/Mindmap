export interface User {
  id: string;
  email: string;
  name: string;
  avatar: string;
  sharesMoodsWithAI: boolean; // Their choice. Off unless they turn it on.
  joinedDate: Date;
}

export interface MoodEntry {
  id: string;
  mood: string;
  intensity: number;
  notes: string;
  timestamp: Date;
}

export interface Habit {
  id: string;
  name: string;
  description: string;
  category: string;
  completions: string[]; // days done, as 'yyyy-MM-dd'
}

export interface ChatMessage {
  id: string;
  type: 'user' | 'ai';
  content: string;
  timestamp: Date;
  isCrisis?: boolean;
}

export interface UserData {
  moods: MoodEntry[]; // newest first
  habits: Habit[]; // oldest first
  chatHistory: ChatMessage[]; // oldest first
}

// Longest text the database accepts for each field.
export const LIMITS = { name: 100, habitDescription: 1000, moodNotes: 5000, chatMessage: 10_000 };
