import { create } from "zustand";

export type AirMode = "writing" | "ninja" | "sorcerer" | "storm";
type AirModeState = Readonly<{
  selectedMode: AirMode;
  awake: boolean;
  muted: boolean;
  selectMode: (mode: AirMode) => void;
  setAwake: (awake: boolean) => void;
  setMuted: (muted: boolean) => void;
}>;

export const useAirModeStore = create<AirModeState>((set) => ({
  selectedMode: "writing",
  awake: false,
  muted: false,
  selectMode: (selectedMode) => set({ selectedMode }),
  setAwake: (awake) => set({ awake }),
  setMuted: (muted) => set({ muted }),
}));
