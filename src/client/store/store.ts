import { create } from 'zustand'
import type { Grave } from '../../shared/contracts'

export type { Grave } from '../../shared/contracts'

interface AppState {
  connectionStatus: 'STABLE' | 'SEVERED';
  setConnectionStatus: (status: AppState['connectionStatus']) => void;
  ritualStage: 'arrive' | 'bury' | 'summon' | 'dream' | 'leave';
  setRitualStage: (stage: AppState['ritualStage']) => void;
  // Graveyard
  graves: Grave[];
  setGraves: (graves: Grave[]) => void;
  selectedGrave: Grave | null;
  selectGrave: (grave: Grave | null) => void;
  agentLinkRequest: number;
  linkAgent: (grave: Grave) => void;

  // Chat
  sessionId: string | null;
  setSessionId: (id: string | null) => void;
}

export const useStore = create<AppState>((set) => ({
  connectionStatus: 'STABLE',
  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),
  ritualStage: 'arrive',
  setRitualStage: (ritualStage) => set({ ritualStage }),
  graves: [],
  setGraves: (graves) => set({ graves }),
  selectedGrave: null,
  selectGrave: (grave) => set({ selectedGrave: grave }),
  agentLinkRequest: 0,
  linkAgent: (grave) => set((state) => ({
    selectedGrave: grave,
    agentLinkRequest: state.agentLinkRequest + 1,
  })),

  sessionId: null,
  setSessionId: (id) => set({ sessionId: id }),
}))
