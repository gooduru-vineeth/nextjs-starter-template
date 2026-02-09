import { preferenceRepository } from '../repositories/preference.repository';
import type { UserPreference, NewUserPreference } from '@/lib/db/schema';

interface PreferencesResponse {
  defaultVoiceId: string | null;
  defaultSpeed: number;
  defaultLanguage: string;
  theme: string;
  fontSize: number;
  lineSpacing: number;
  progressSyncInterval: number;
}

const DEFAULT_PREFERENCES: PreferencesResponse = {
  defaultVoiceId: null,
  defaultSpeed: 1.0,
  defaultLanguage: 'en',
  theme: 'system',
  fontSize: 16,
  lineSpacing: 1.6,
  progressSyncInterval: 120
};

function toResponse(pref: UserPreference): PreferencesResponse {
  return {
    defaultVoiceId: pref.defaultVoiceId,
    defaultSpeed: pref.defaultSpeed ?? DEFAULT_PREFERENCES.defaultSpeed,
    defaultLanguage:
      pref.defaultLanguage ?? DEFAULT_PREFERENCES.defaultLanguage,
    theme: pref.theme ?? DEFAULT_PREFERENCES.theme,
    fontSize: pref.fontSize ?? DEFAULT_PREFERENCES.fontSize,
    lineSpacing: pref.lineSpacing ?? DEFAULT_PREFERENCES.lineSpacing,
    progressSyncInterval:
      pref.progressSyncInterval ?? DEFAULT_PREFERENCES.progressSyncInterval
  };
}

export const preferenceService = {
  async getPreferences(userId: string): Promise<PreferencesResponse> {
    const pref = await preferenceRepository.findByUserId(userId);
    if (!pref) {
      return DEFAULT_PREFERENCES;
    }
    return toResponse(pref);
  },

  async updatePreferences(
    userId: string,
    data: Partial<NewUserPreference>
  ): Promise<PreferencesResponse> {
    const pref = await preferenceRepository.upsert(userId, data);
    return toResponse(pref);
  }
};
