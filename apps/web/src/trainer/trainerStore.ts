import { create } from 'zustand';

export interface TourStep {
  target: string;
  title: string;
  body: string;
}

interface TrainerState {
  tour: { id: string; title: string; steps: TourStep[] } | null;
  step: number;
  startTour: (t: { id: string; title: string; steps: TourStep[] }) => void;
  setStep: (n: number) => void;
  endTour: () => void;
  activeTask: string | null;
  setActiveTask: (id: string | null) => void;
}

export const useTrainer = create<TrainerState>((set) => ({
  tour: null,
  step: 0,
  startTour: (tour) => set({ tour, step: 0 }),
  setStep: (step) => set({ step }),
  endTour: () => set({ tour: null, step: 0 }),
  activeTask: null,
  setActiveTask: (activeTask) => set({ activeTask }),
}));
