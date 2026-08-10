import { create } from 'zustand'
import type { Grave } from '../../shared/contracts'

export type { Grave } from '../../shared/contracts'

export type MemoryIngressState = 'idle' | 'uploading' | 'absorbing' | 'error'

export interface MemoryIngress {
  state: MemoryIngressState
  graveId?: string
  fileName?: string
  message?: string
}

export interface PhotoMemoryRitual {
  id: number
  graveId: string
  previewImage: HTMLImageElement
  fileName: string
  memoryId: string
}

interface AppState {
  connectionStatus: 'STABLE' | 'SEVERED';
  setConnectionStatus: (status: AppState['connectionStatus']) => void;
  ritualStage: 'arrive' | 'bury' | 'summon' | 'dream' | 'leave';
  setRitualStage: (stage: AppState['ritualStage']) => void;
  terminalOpen: boolean;
  setTerminalOpen: (open: boolean) => void;
  worldView: { azimuth: number; zoom: number; aligned: boolean };
  setWorldView: (view: AppState['worldView']) => void;
  // Graveyard
  graves: Grave[];
  setGraves: (graves: Grave[]) => void;
  selectedGrave: Grave | null;
  selectGrave: (grave: Grave | null) => void;
  agentLinkRequest: number;
  linkAgent: (grave: Grave) => void;
  memoryIngress: MemoryIngress;
  memoryRitual: PhotoMemoryRitual | null;
  memoryRitualSequence: number;
  beginMemoryIngress: (graveId: string, fileName: string) => void;
  appendGravePhoto: (graveId: string, photo: NonNullable<Grave['photos']>[number]) => void;
  absorbPhotoMemory: (ritual: Omit<PhotoMemoryRitual, 'id'>) => void;
  failMemoryIngress: (graveId: string, fileName: string, message: string) => void;
  completePhotoMemory: (ritualId: number) => void;

  // Chat
  sessionId: string | null;
  setSessionId: (id: string | null) => void;
}

export const useStore = create<AppState>((set) => ({
  connectionStatus: 'STABLE',
  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),
  ritualStage: 'arrive',
  setRitualStage: (ritualStage) => set({ ritualStage }),
  terminalOpen: false,
  setTerminalOpen: (terminalOpen) => set({ terminalOpen }),
  worldView: { azimuth: 45, zoom: 1, aligned: true },
  setWorldView: (worldView) => set({ worldView }),
  graves: [],
  setGraves: (graves) => set({ graves }),
  selectedGrave: null,
  selectGrave: (grave) => set({ selectedGrave: grave }),
  agentLinkRequest: 0,
  linkAgent: (grave) => set((state) => ({
    selectedGrave: grave,
    agentLinkRequest: state.agentLinkRequest + 1,
  })),
  memoryIngress: { state: 'idle' },
  memoryRitual: null,
  memoryRitualSequence: 0,
  beginMemoryIngress: (graveId, fileName) => set({
    memoryIngress: { state: 'uploading', graveId, fileName },
  }),
  appendGravePhoto: (graveId, photo) => set((state) => {
    const update = (grave: Grave) => grave.id === graveId
      ? { ...grave, photos: [...(grave.photos ?? []), photo] }
      : grave
    return {
      graves: state.graves.map(update),
      selectedGrave: state.selectedGrave?.id === graveId ? update(state.selectedGrave) : state.selectedGrave,
    }
  }),
  absorbPhotoMemory: (ritual) => set((state) => {
    const id = state.memoryRitualSequence + 1
    return {
      memoryRitualSequence: id,
      memoryRitual: { ...ritual, id },
      memoryIngress: { state: 'absorbing', graveId: ritual.graveId, fileName: ritual.fileName },
    }
  }),
  failMemoryIngress: (graveId, fileName, message) => set({
    memoryIngress: { state: 'error', graveId, fileName, message },
  }),
  completePhotoMemory: (ritualId) => set((state) => state.memoryRitual?.id === ritualId
    ? { memoryRitual: null, memoryIngress: { state: 'idle' } }
    : state),

  sessionId: null,
  setSessionId: (id) => set({ sessionId: id }),
}))
