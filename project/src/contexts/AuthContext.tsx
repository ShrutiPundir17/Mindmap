import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import * as backend from '../lib/backend';
import type { User } from '../lib/types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean; // Still finding out whether someone is signed in.
  isResettingPassword: boolean; // Arrived from a password reset email.
}

interface AuthContextType {
  state: AuthState;
  logout: () => Promise<void>;
  finishPasswordReset: (password: string) => Promise<void>;
  updateProfile: (changes: backend.ProfileChanges) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  // undefined until the first answer arrives, null when signed out.
  const [session, setSession] = useState<backend.SessionUser | null | undefined>(undefined);
  const [profile, setProfile] = useState<User | null>(null);
  const [isResettingPassword, setIsResettingPassword] = useState(backend.openedFromPasswordReset);

  useEffect(
    () =>
      backend.onSessionChange((next, isPasswordReset) => {
        // This also fires on token refreshes; only react when the person changes.
        setSession(previous => (previous && previous.id === next?.id ? previous : next));
        if (isPasswordReset) setIsResettingPassword(true);
      }),
    []
  );

  useEffect(() => {
    if (!session) return;
    let isCurrent = true;
    backend
      .fetchProfile(session)
      .catch(() => ({ ...session, avatar: '👤', sharesMoodsWithAI: false }))
      .then(user => {
        if (isCurrent) setProfile(user);
      });
    return () => {
      isCurrent = false;
    };
  }, [session]);

  const user = session && profile?.id === session.id ? profile : null;

  const finishPasswordReset = async (password: string) => {
    await backend.updatePassword(password);
    setIsResettingPassword(false);
  };

  const updateProfile = async (changes: backend.ProfileChanges) => {
    if (!user) return;
    await backend.updateProfile(user.id, changes);
    setProfile({ ...user, ...changes });
  };

  return (
    <AuthContext.Provider
      value={{
        state: {
          user,
          isAuthenticated: user !== null,
          isLoading: session === undefined || (session !== null && user === null),
          isResettingPassword: isResettingPassword && user !== null,
        },
        logout: backend.signOut,
        finishPasswordReset,
        updateProfile,
        deleteAccount: backend.deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
