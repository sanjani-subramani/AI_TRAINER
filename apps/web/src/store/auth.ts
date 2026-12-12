import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface User {
  id: number;
  username: string;
  full_name: string;
  role: string;
  role_label: string;
  is_trainee: boolean;
  language: string;
  branch_code: string;
  permissions: Record<string, string[]>;
  voice_consent: boolean;
  sandbox_resets: number;
}

interface AuthState {
  token: string | null;
  user: User | null;
  login: (token: string, user: User) => void;
  setUser: (user: User) => void;
  logout: () => void;
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      login: (token, user) => set({ token, user }),
      setUser: (user) => set({ user }),
      logout: () => set({ token: null, user: null }),
    }),
    { name: 'kcpl-training-auth' },
  ),
);

export function can(user: User | null, module: string, action = 'view'): boolean {
  return !!user?.permissions?.[module]?.includes(action);
}
