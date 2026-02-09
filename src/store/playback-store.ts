import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

interface PlaybackState {
  isPlaying: boolean;
  currentOffset: number;
  currentParagraphIndex: number;
  speed: number;
  voiceId: string | null;
  isBuffering: boolean;
  duration: number;
}

interface PlaybackActions {
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  seekTo: (offset: number, paragraphIndex: number) => void;
  setSpeed: (speed: number) => void;
  setVoice: (voiceId: string) => void;
  setBuffering: (buffering: boolean) => void;
  setDuration: (duration: number) => void;
  skipForward: () => void;
  skipBackward: () => void;
  reset: () => void;
}

type PlaybackStore = PlaybackState & PlaybackActions;

const initialState: PlaybackState = {
  isPlaying: false,
  currentOffset: 0,
  currentParagraphIndex: 0,
  speed: 1.0,
  voiceId: null,
  isBuffering: false,
  duration: 0
};

export const usePlaybackStore = create<PlaybackStore>()(
  immer((set) => ({
    ...initialState,

    play: () =>
      set((state) => {
        state.isPlaying = true;
      }),

    pause: () =>
      set((state) => {
        state.isPlaying = false;
      }),

    togglePlay: () =>
      set((state) => {
        state.isPlaying = !state.isPlaying;
      }),

    seekTo: (offset, paragraphIndex) =>
      set((state) => {
        state.currentOffset = offset;
        state.currentParagraphIndex = paragraphIndex;
      }),

    setSpeed: (speed) =>
      set((state) => {
        state.speed = Math.min(4.0, Math.max(0.5, speed));
      }),

    setVoice: (voiceId) =>
      set((state) => {
        state.voiceId = voiceId;
      }),

    setBuffering: (buffering) =>
      set((state) => {
        state.isBuffering = buffering;
      }),

    setDuration: (duration) =>
      set((state) => {
        state.duration = duration;
      }),

    skipForward: () =>
      set((state) => {
        state.currentParagraphIndex += 1;
      }),

    skipBackward: () =>
      set((state) => {
        state.currentParagraphIndex = Math.max(
          0,
          state.currentParagraphIndex - 1
        );
      }),

    reset: () => set(() => initialState)
  }))
);
