import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

interface PreferencesState {
  defaultVoiceId: string | null;
  defaultSpeed: number;
  defaultLanguage: string;
  theme: string;
  fontSize: number;
  lineSpacing: number;
  progressSyncInterval: number;
  isLoaded: boolean;
}

interface PreferencesActions {
  fetchPreferences: () => Promise<void>;
  updatePreferences: (data: Partial<PreferencesState>) => Promise<void>;
  reset: () => void;
}

type PreferencesStore = PreferencesState & PreferencesActions;

const initialState: PreferencesState = {
  defaultVoiceId: null,
  defaultSpeed: 1.0,
  defaultLanguage: 'en',
  theme: 'system',
  fontSize: 16,
  lineSpacing: 1.6,
  progressSyncInterval: 120,
  isLoaded: false
};

export const usePreferencesStore = create<PreferencesStore>()(
  immer((set) => ({
    ...initialState,

    fetchPreferences: async () => {
      try {
        const response = await fetch('/api/user/preferences');
        if (response.ok) {
          const data = await response.json();
          set((state) => {
            state.defaultVoiceId = data.defaultVoiceId;
            state.defaultSpeed = data.defaultSpeed;
            state.defaultLanguage = data.defaultLanguage;
            state.theme = data.theme;
            state.fontSize = data.fontSize;
            state.lineSpacing = data.lineSpacing;
            state.progressSyncInterval = data.progressSyncInterval;
            state.isLoaded = true;
          });
        }
      } catch {
        // Keep defaults if fetch fails
        set((state) => {
          state.isLoaded = true;
        });
      }
    },

    updatePreferences: async (data) => {
      try {
        const response = await fetch('/api/user/preferences', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        if (response.ok) {
          const updated = await response.json();
          set((state) => {
            state.defaultVoiceId = updated.defaultVoiceId;
            state.defaultSpeed = updated.defaultSpeed;
            state.defaultLanguage = updated.defaultLanguage;
            state.theme = updated.theme;
            state.fontSize = updated.fontSize;
            state.lineSpacing = updated.lineSpacing;
            state.progressSyncInterval = updated.progressSyncInterval;
          });
        }
      } catch {
        // Silently fail — state stays as-is
      }
    },

    reset: () => set(() => initialState)
  }))
);
