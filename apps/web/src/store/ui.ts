import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ToastKind = 'success' | 'error' | 'warning' | 'info';

interface UiState {
  fy: string;
  setFy: (fy: string) => void;
  favourites: { path: string; label: string }[];
  toggleFavourite: (path: string, label: string) => void;
  sideOpen: boolean;
  setSideOpen: (v: boolean) => void;
  trainerOpen: boolean;
  trainerTab: string;
  openTrainer: (tab?: string) => void;
  closeTrainer: () => void;
  toast: { msg: string; kind: ToastKind; key: number } | null;
  notify: (msg: string, kind?: ToastKind) => void;
  clearToast: () => void;
}

function currentFy(): string {
  const d = new Date();
  const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `${y}-${y + 1}`;
}

export const FY_OPTIONS = Array.from({ length: 13 }, (_, i) => `${2014 + i}-${2015 + i}`);

export const useUi = create<UiState>()(
  persist(
    (set, get) => ({
      fy: currentFy(),
      setFy: (fy) => set({ fy }),
      favourites: [],
      toggleFavourite: (path, label) => {
        const favs = get().favourites;
        set({
          favourites: favs.some((f) => f.path === path)
            ? favs.filter((f) => f.path !== path)
            : [...favs, { path, label }].slice(-12),
        });
      },
      sideOpen: true,
      setSideOpen: (v) => set({ sideOpen: v }),
      trainerOpen: false,
      trainerTab: 'guide',
      openTrainer: (tab) => set({ trainerOpen: true, trainerTab: tab ?? get().trainerTab }),
      closeTrainer: () => set({ trainerOpen: false }),
      toast: null,
      notify: (msg, kind = 'success') => set({ toast: { msg, kind, key: Date.now() } }),
      clearToast: () => set({ toast: null }),
    }),
    {
      name: 'kcpl-training-ui',
      partialize: (s) => ({ fy: s.fy, favourites: s.favourites, sideOpen: s.sideOpen }),
    },
  ),
);

export const notify = (msg: string, kind?: ToastKind) => useUi.getState().notify(msg, kind);
