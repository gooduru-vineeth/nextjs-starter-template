import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

type ThemeMode = 'light' | 'dark' | 'sepia';
type FontFamily = 'default' | 'serif' | 'mono' | 'dyslexia';

interface ReadingSettingsState {
  fontSize: number;
  lineSpacing: number;
  theme: ThemeMode;
  fontFamily: FontFamily;
}

interface ReadingSettingsActions {
  setFontSize: (size: number) => void;
  setLineSpacing: (spacing: number) => void;
  setTheme: (theme: ThemeMode) => void;
  setFontFamily: (font: FontFamily) => void;
  reset: () => void;
}

type ReadingSettingsStore = ReadingSettingsState & ReadingSettingsActions;

const initialState: ReadingSettingsState = {
  fontSize: 18,
  lineSpacing: 1.6,
  theme: 'light',
  fontFamily: 'default'
};

export type { ThemeMode, FontFamily };

export const useReadingSettingsStore = create<ReadingSettingsStore>()(
  immer((set) => ({
    ...initialState,

    setFontSize: (size) =>
      set((state) => {
        state.fontSize = Math.min(28, Math.max(12, size));
      }),

    setLineSpacing: (spacing) =>
      set((state) => {
        state.lineSpacing = Math.min(2.4, Math.max(1.2, spacing));
      }),

    setTheme: (theme) =>
      set((state) => {
        state.theme = theme;
      }),

    setFontFamily: (font) =>
      set((state) => {
        state.fontFamily = font;
      }),

    reset: () => set(() => initialState)
  }))
);
