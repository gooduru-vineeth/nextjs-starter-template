import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

interface PlaybackState {
  isPlaying: boolean;
  currentSentenceIndex: number;
  playbackSpeed: number;
  currentVoiceId: string;
  buffering: boolean;
  error: string | null;
}

interface PlaybackActions {
  setIsPlaying: (playing: boolean) => void;
  setCurrentSentenceIndex: (index: number) => void;
  setPlaybackSpeed: (speed: number) => void;
  setCurrentVoiceId: (voiceId: string) => void;
  setBuffering: (buffering: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

type PlaybackStore = PlaybackState & PlaybackActions;

const initialState: PlaybackState = {
  isPlaying: false,
  currentSentenceIndex: 0,
  playbackSpeed: 1.0,
  currentVoiceId: '',
  buffering: false,
  error: null
};

export const usePlaybackStore = create<PlaybackStore>()(
  immer((set) => ({
    ...initialState,

    setIsPlaying: (playing) =>
      set((state) => {
        state.isPlaying = playing;
        if (playing) state.error = null;
      }),

    setCurrentSentenceIndex: (index) =>
      set((state) => {
        state.currentSentenceIndex = index;
      }),

    setPlaybackSpeed: (speed) =>
      set((state) => {
        state.playbackSpeed = speed;
      }),

    setCurrentVoiceId: (voiceId) =>
      set((state) => {
        state.currentVoiceId = voiceId;
      }),

    setBuffering: (buffering) =>
      set((state) => {
        state.buffering = buffering;
      }),

    setError: (error) =>
      set((state) => {
        state.error = error;
      }),

    reset: () => set(() => initialState)
  }))
);
