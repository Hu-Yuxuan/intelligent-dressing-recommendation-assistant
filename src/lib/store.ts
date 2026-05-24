"use client";

import { create } from "zustand";
import type {
  AnalyzeResult,
  Scene,
  StylePreference,
  UserProfile,
} from "./types";

export type TryOnStatus = "idle" | "loading" | "done" | "error";

export interface TryOnState {
  status: TryOnStatus;
  url?: string;
  error?: string;
}

interface FlowState {
  profile: Partial<UserProfile>;
  photoDataUrl: string | null;
  scene: Scene | null;
  styles: StylePreference[];
  result: AnalyzeResult | null;
  mode: "real" | "mock" | null;
  costMs: number | null;
  loading: boolean;
  error: string | null;
  tryOnImages: Record<string, TryOnState>;

  setProfile: (p: Partial<UserProfile>) => void;
  setPhoto: (url: string | null) => void;
  setScene: (s: Scene | null) => void;
  setStyles: (s: StylePreference[]) => void;
  setResult: (r: AnalyzeResult | null) => void;
  setMeta: (m: { mode?: "real" | "mock" | null; costMs?: number | null }) => void;
  setLoading: (v: boolean) => void;
  setError: (e: string | null) => void;
  setTryOn: (outfitId: string, state: TryOnState) => void;
  resetTryOn: () => void;
  reset: () => void;
}

export const useFlowStore = create<FlowState>((set) => ({
  profile: {},
  photoDataUrl: null,
  scene: null,
  styles: [],
  result: null,
  mode: null,
  costMs: null,
  loading: false,
  error: null,
  tryOnImages: {},

  setProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
  setPhoto: (url) => set({ photoDataUrl: url }),
  setScene: (sc) => set({ scene: sc }),
  setStyles: (st) => set({ styles: st }),
  setResult: (r) => set({ result: r }),
  setMeta: (m) =>
    set((s) => ({
      mode: m.mode !== undefined ? m.mode : s.mode,
      costMs: m.costMs !== undefined ? m.costMs : s.costMs,
    })),
  setLoading: (v) => set({ loading: v }),
  setError: (e) => set({ error: e }),
  setTryOn: (outfitId, state) =>
    set((s) => ({
      tryOnImages: { ...s.tryOnImages, [outfitId]: state },
    })),
  resetTryOn: () => set({ tryOnImages: {} }),
  reset: () =>
    set({
      profile: {},
      photoDataUrl: null,
      scene: null,
      styles: [],
      result: null,
      mode: null,
      costMs: null,
      loading: false,
      error: null,
      tryOnImages: {},
    }),
}));
