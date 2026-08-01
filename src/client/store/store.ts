import { create } from 'zustand'
import type { Grave } from '../../shared/contracts'

export type { Grave } from '../../shared/contracts'

interface AppState {
  ritualStage: 'arrive' | 'bury' | 'summon' | 'dream' | 'leave';
  setRitualStage: (stage: AppState['ritualStage']) => void;
  // Graveyard
  graves: Grave[];
  setGraves: (graves: Grave[]) => void;
  selectedGrave: Grave | null;
  selectGrave: (grave: Grave | null) => void;

  // Chat
  sessionId: string | null;
  setSessionId: (id: string | null) => void;
}

export const useStore = create<AppState>((set) => ({
  ritualStage: 'arrive',
  setRitualStage: (ritualStage) => set({ ritualStage }),
  graves: [],
  setGraves: (graves) => set({ graves }),
  selectedGrave: null,
  selectGrave: (grave) => set({ selectedGrave: grave }),

  sessionId: null,
  setSessionId: (id) => set({ sessionId: id }),
}))
