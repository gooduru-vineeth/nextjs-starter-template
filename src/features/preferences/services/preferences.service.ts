import { UserPreference } from '@/lib/db/schema'

import { preferencesRepository } from '../repositories/preferences.repository'

interface UpdatePreferencesInput {
  defaultSpeed?: number
  defaultVoice?: string
  fontSize?: number
  readingTheme?: string
  autoSaveInterval?: number
}

export const preferencesService = {
  async getPreferences(userId: string): Promise<UserPreference | null> {
    return preferencesRepository.findByUserId(userId)
  },

  async updatePreferences(
    userId: string,
    input: UpdatePreferencesInput
  ): Promise<UserPreference> {
    return preferencesRepository.upsert(userId, input)
  }
}
