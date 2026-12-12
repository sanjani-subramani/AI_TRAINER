import { create } from 'zustand';

export interface DialerLead {
  id: number;
  code: string;
  name: string;
  phone: string;
  status: string;
  calls_remaining: number;
}

interface DialerState {
  lead: DialerLead | null;
  setLead: (l: DialerLead | null) => void;
  calling: boolean;
  startedAt: number | null;
  lastDuration: number;
  disposeOpen: boolean;
  practiceOpen: boolean;
  startCall: () => void;
  endCall: () => number;
  openDispose: (v: boolean) => void;
  openPractice: (v: boolean) => void;
}

/** Simulated dialer: no telephony - the call is only a timer. */
export const useDialer = create<DialerState>((set, get) => ({
  lead: null,
  setLead: (lead) => set({ lead }),
  calling: false,
  startedAt: null,
  lastDuration: 0,
  disposeOpen: false,
  practiceOpen: false,
  startCall: () => set({ calling: true, startedAt: Date.now() }),
  endCall: () => {
    const s = get().startedAt;
    const d = s ? Math.round((Date.now() - s) / 1000) : 0;
    set({ calling: false, startedAt: null, lastDuration: d });
    return d;
  },
  openDispose: (v) => set({ disposeOpen: v }),
  openPractice: (v) => set({ practiceOpen: v }),
}));
