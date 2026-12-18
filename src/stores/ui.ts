"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface UiState {
  activeGameId: string | null;
  activeLogId: string | null;
  /** Bumps when the user switches logs, so the composer remounts; adopting a new draft's id does not. */
  composerKey: number;
  selectedDestinationIds: string[];
  shortcutsOpen: boolean;
  setActiveGame: (id: string | null) => void;
  setActiveLog: (id: string | null) => void;
  adoptCreatedLog: (id: string) => void;
  setSelectedDestinations: (ids: string[]) => void;
  toggleDestination: (id: string) => void;
  setShortcutsOpen: (open: boolean) => void;
}

/** UI-only state. Server data lives in TanStack Query. */
export const useUi = create<UiState>()(
  persist(
    (set) => ({
      activeGameId: null,
      activeLogId: null,
      composerKey: 0,
      selectedDestinationIds: [],
      shortcutsOpen: false,
      setActiveGame: (id) => set((s) => (s.activeGameId === id ? {} : { activeGameId: id, activeLogId: null, composerKey: s.composerKey + 1 })),
      setActiveLog: (id) => set((s) => ({ activeLogId: id, composerKey: s.composerKey + 1 })),
      adoptCreatedLog: (id) => set({ activeLogId: id }),
      setSelectedDestinations: (ids) => set({ selectedDestinationIds: ids }),
      toggleDestination: (id) =>
        set((s) => ({
          selectedDestinationIds: s.selectedDestinationIds.includes(id)
            ? s.selectedDestinationIds.filter((d) => d !== id)
            : [...s.selectedDestinationIds, id],
        })),
      setShortcutsOpen: (open) => set({ shortcutsOpen: open }),
    }),
    {
      name: "devdex-ui",
      partialize: (s) => ({
        activeGameId: s.activeGameId,
        activeLogId: s.activeLogId,
        selectedDestinationIds: s.selectedDestinationIds,
      }),
    },
  ),
);
