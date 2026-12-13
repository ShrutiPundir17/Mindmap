import React, { createContext, useContext, useReducer, ReactNode, useEffect, useMemo } from 'react';
import { useAuth } from './AuthContext';
import { bestStreak, currentStreak, readCompletions, toggleDay } from '../lib/habits';
import { useToday } from '../lib/useToday';

interface MoodEntry {
  id: string;
  mood: string;
  intensity: number;
  notes: string;
  timestamp: Date;
}

interface Habit {
  id: string;
  name: string;
  description: string;
  category: string;
  completions: string[]; // days done, as 'yyyy-MM-dd'
}

// A habit plus what its completions mean today. Never saved.
interface HabitStatus extends Habit {
  completed: boolean;
  streak: number;
  bestStreak: number;
}

export interface ChatMessage {
  id: string;
  type: 'user' | 'ai';
  content: string;
  timestamp: Date;
  isCrisis?: boolean;
}

interface ChatExchange {
  userMessage: ChatMessage;
  aiResponse: ChatMessage;
}

interface AppState {
  moods: MoodEntry[];
  habits: Habit[];
  chatHistory: ChatExchange[];
  isLoading: boolean;
}

type AppAction =
  | { type: 'LOAD_USER_DATA'; payload: Partial<AppState> }
  | { type: 'ADD_MOOD'; payload: MoodEntry }
  | { type: 'ADD_HABIT'; payload: Habit }
  | { type: 'TOGGLE_HABIT'; payload: { habitId: string; day: string } }
  | { type: 'ADD_CHAT_MESSAGE'; payload: ChatExchange }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'RESET_DATA' };

// Dates become ISO strings once saved to localStorage.
type SavedMood = Omit<MoodEntry, 'timestamp'> & { timestamp: string };
type SavedHabit = Omit<Habit, 'completions'> & Parameters<typeof readCompletions>[0];
type SavedMessage = Omit<ChatMessage, 'timestamp'> & { timestamp: string };
type SavedExchange = { userMessage: SavedMessage; aiResponse: SavedMessage };

const readMessage = (message: SavedMessage): ChatMessage => ({
  ...message,
  timestamp: new Date(message.timestamp),
});

interface AppContextType {
  state: Omit<AppState, 'habits'> & { habits: HabitStatus[] };
  dispatch: React.Dispatch<AppAction>;
  addMoodEntry: (mood: string, intensity: number, notes: string) => void;
  addHabit: (habit: Omit<Habit, 'id' | 'completions'>) => void;
  toggleHabit: (habitId: string) => void;
  addChatMessage: (message: ChatExchange) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const initialState: AppState = {
  moods: [],
  habits: [],
  chatHistory: [],
  isLoading: false,
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'LOAD_USER_DATA':
      return {
        ...state,
        ...action.payload,
      };
    case 'ADD_MOOD':
      return {
        ...state,
        moods: [action.payload, ...state.moods],
      };
    case 'ADD_HABIT':
      return {
        ...state,
        habits: [...state.habits, action.payload],
      };
    case 'TOGGLE_HABIT':
      return {
        ...state,
        habits: state.habits.map(habit =>
          habit.id === action.payload.habitId
            ? { ...habit, completions: toggleDay(habit.completions, action.payload.day) }
            : habit
        ),
      };
    case 'ADD_CHAT_MESSAGE':
      return {
        ...state,
        chatHistory: [...state.chatHistory, action.payload],
      };
    case 'SET_LOADING':
      return {
        ...state,
        isLoading: action.payload,
      };
    case 'RESET_DATA':
      return initialState;
    default:
      return state;
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const { state: authState } = useAuth();
  const today = useToday();

  const habits = useMemo(
    () =>
      state.habits.map(habit => ({
        ...habit,
        completed: habit.completions.includes(today),
        streak: currentStreak(habit.completions, today),
        bestStreak: bestStreak(habit.completions),
      })),
    [state.habits, today]
  );

  // Load user-specific data when user logs in
  useEffect(() => {
    if (authState.user) {
      const savedData = localStorage.getItem(`mindmate_data_${authState.user.id}`);
      if (savedData) {
        try {
          const userData = JSON.parse(savedData);
          // Convert date strings back to Date objects
          const processedData = {
            ...userData,
            moods: userData.moods?.map((mood: SavedMood) => ({
              ...mood,
              timestamp: new Date(mood.timestamp),
            })) || [],
            habits: userData.habits?.map((habit: SavedHabit) => ({
              id: habit.id,
              name: habit.name,
              description: habit.description,
              category: habit.category,
              completions: readCompletions(habit),
            })) || [],
            chatHistory: userData.chatHistory?.map((exchange: SavedExchange) => ({
              userMessage: readMessage(exchange.userMessage),
              aiResponse: readMessage(exchange.aiResponse),
            })) || [],
          };
          dispatch({ type: 'LOAD_USER_DATA', payload: processedData });
        } catch (error) {
          console.error('Error loading user data:', error);
        }
      }
    } else {
      dispatch({ type: 'RESET_DATA' });
    }
  }, [authState.user]);

  // Save user data whenever state changes
  useEffect(() => {
    if (authState.user && (state.moods.length > 0 || state.habits.length > 0 || state.chatHistory.length > 0)) {
      localStorage.setItem(`mindmate_data_${authState.user.id}`, JSON.stringify(state));
    }
  }, [state, authState.user]);

  const addMoodEntry = (mood: string, intensity: number, notes: string) => {
    const entry: MoodEntry = {
      id: Date.now().toString(),
      mood,
      intensity,
      notes,
      timestamp: new Date(),
    };
    dispatch({ type: 'ADD_MOOD', payload: entry });
  };

  const addHabit = (habitData: Omit<Habit, 'id' | 'completions'>) => {
    const habit: Habit = {
      ...habitData,
      id: Date.now().toString(),
      completions: [],
    };
    dispatch({ type: 'ADD_HABIT', payload: habit });
  };

  const toggleHabit = (habitId: string) => {
    dispatch({ type: 'TOGGLE_HABIT', payload: { habitId, day: today } });
  };

  const addChatMessage = (message: ChatExchange) => {
    dispatch({ type: 'ADD_CHAT_MESSAGE', payload: message });
  };

  return (
    <AppContext.Provider
      value={{
        state: { ...state, habits },
        dispatch,
        addMoodEntry,
        addHabit,
        toggleHabit,
        addChatMessage,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}