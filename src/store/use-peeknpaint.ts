import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { wordById } from '@/data/words';

export type Stroke = { id: string; color: string; points: string };
export type StickerItem = {
  id: string;
  kind: 'emoji' | 'image';
  value: string;
  x: number;
  y: number;
  scale: number;
};
export type FacePlace = { uri: string; x: number; y: number; scale: number };

export type Artwork = {
  id: string;
  wordId: string;
  createdAt: number;
  photoUri?: string;
  fills: Record<string, string>;
  strokes: Stroke[];
  stickers: StickerItem[];
  face?: FacePlace;
  detail: number;
  removeBg: boolean;
};

type Session = Omit<Artwork, 'id' | 'createdAt'>;

const emptySession = (wordId = 'tiger'): Session => ({
  wordId,
  fills: {},
  strokes: [],
  stickers: [],
  detail: 0.35,
  removeBg: true,
});

function dayKey(time: number) {
  const date = new Date(time);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

type SpotState = {
  hydrated: boolean;
  seenWelcome: boolean;
  seenOnboarding: boolean;
  homeLanguage: string;
  session: Session;
  album: Artwork[];
  setHydrated: () => void;
  start: (homeLanguage: string) => void;
  finishOnboarding: (homeLanguage?: string) => void;
  setWord: (wordId: string) => void;
  setPhoto: (uri?: string) => void;
  setDetail: (detail: number) => void;
  setRemoveBg: (removeBg: boolean) => void;
  fill: (partId: string, color: string) => void;
  addStroke: (stroke: Stroke) => void;
  removeLastStroke: () => void;
  undo: () => void;
  redo: () => void;
  past: string[];
  future: string[];
  addSticker: (sticker: StickerItem) => void;
  moveSticker: (id: string, x: number, y: number, scale?: number) => void;
  removeSticker: (id: string) => void;
  setFace: (face?: FacePlace) => void;
  saveToAlbum: () => Artwork;
  openArtwork: (id: string) => void;
  streak: () => number;
};

function snapshot(session: Session) {
  return JSON.stringify(session);
}

export const usePeekNPaint = create<SpotState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      seenWelcome: false,
      seenOnboarding: false,
      homeLanguage: 'Tiếng Việt',
      session: emptySession(),
      album: [],
      past: [],
      future: [],
      setHydrated: () => set({ hydrated: true }),
      start: (homeLanguage) => set({ seenWelcome: true, seenOnboarding: true, homeLanguage }),
      finishOnboarding: (homeLanguage = 'Tiếng Việt') =>
        set({ seenOnboarding: true, seenWelcome: true, homeLanguage }),
      setWord: (wordId) =>
        set({
          session: { ...emptySession(wordById(wordId).id), photoUri: get().session.photoUri },
          past: [],
          future: [],
        }),
      setPhoto: (photoUri) => set({ session: { ...get().session, photoUri } }),
      setDetail: (detail) => set({ session: { ...get().session, detail } }),
      setRemoveBg: (removeBg) => set({ session: { ...get().session, removeBg } }),
      fill: (partId, color) => {
        const session = get().session;
        set({
          past: [...get().past, snapshot(session)].slice(-40),
          future: [],
          session: { ...session, fills: { ...session.fills, [partId]: color } },
        });
      },
      addStroke: (stroke) => {
        const session = get().session;
        set({
          past: [...get().past, snapshot(session)].slice(-40),
          future: [],
          session: { ...session, strokes: [...session.strokes, stroke] },
        });
      },
      removeLastStroke: () => {
        const session = get().session;
        if (!session.strokes.length) return;
        set({
          past: [...get().past, snapshot(session)].slice(-40),
          future: [],
          session: { ...session, strokes: session.strokes.slice(0, -1) },
        });
      },
      undo: () => {
        const past = get().past;
        if (!past.length) return;
        const prev = past[past.length - 1];
        set({
          past: past.slice(0, -1),
          future: [...get().future, snapshot(get().session)],
          session: JSON.parse(prev) as Session,
        });
      },
      redo: () => {
        const future = get().future;
        if (!future.length) return;
        const next = future[future.length - 1];
        set({
          future: future.slice(0, -1),
          past: [...get().past, snapshot(get().session)],
          session: JSON.parse(next) as Session,
        });
      },
      addSticker: (sticker) =>
        set({ session: { ...get().session, stickers: [...get().session.stickers, sticker] } }),
      moveSticker: (id, x, y, scale) =>
        set({
          session: {
            ...get().session,
            stickers: get().session.stickers.map((item) =>
              item.id === id ? { ...item, x, y, scale: scale ?? item.scale } : item,
            ),
          },
        }),
      removeSticker: (id) =>
        set({
          session: {
            ...get().session,
            stickers: get().session.stickers.filter((item) => item.id !== id),
          },
        }),
      setFace: (face) => set({ session: { ...get().session, face } }),
      saveToAlbum: () => {
        const session = get().session;
        const artwork: Artwork = {
          ...session,
          id: `${session.wordId}-${Date.now()}`,
          createdAt: Date.now(),
        };
        set({ album: [artwork, ...get().album] });
        return artwork;
      },
      openArtwork: (id) => {
        const artwork = get().album.find((item) => item.id === id);
        if (!artwork) return;
        const { id: _id, createdAt: _created, ...session } = artwork;
        set({ session, past: [], future: [] });
      },
      streak: () => {
        const days = new Set(get().album.map((item) => dayKey(item.createdAt)));
        let count = 0;
        const cursor = new Date();
        while (days.has(dayKey(cursor.getTime()))) {
          count += 1;
          cursor.setDate(cursor.getDate() - 1);
        }
        return count;
      },
    }),
    {
      name: 'peeknpaint.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        seenWelcome: state.seenWelcome,
        seenOnboarding: state.seenOnboarding,
        homeLanguage: state.homeLanguage,
        album: state.album,
        session: state.session,
      }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<SpotState>;
        return {
          ...current,
          ...saved,
          // Older installs already past welcome → skip new onboarding.
          seenOnboarding: saved.seenOnboarding ?? saved.seenWelcome ?? false,
        };
      },
      onRehydrateStorage: () => (state) => {
        state?.setHydrated();
      },
    },
  ),
);
