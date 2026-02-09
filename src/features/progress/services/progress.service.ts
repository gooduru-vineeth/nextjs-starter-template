import { PlaybackProgress } from '@/lib/db/schema'

import { progressRepository } from '../repositories/progress.repository'

interface UpdateProgressInput {
  blockId?: string
  charOffset?: number
  percentage?: number
  playbackSpeed?: number
  isComplete?: boolean
}

export const progressService = {
  async getProgress(
    userId: string,
    conversationId: string
  ): Promise<PlaybackProgress | null> {
    return progressRepository.findByUserAndConversation(
      userId,
      conversationId
    )
  },

  async updateProgress(
    userId: string,
    conversationId: string,
    input: UpdateProgressInput
  ): Promise<PlaybackProgress> {
    return progressRepository.upsert(userId, conversationId, {
      ...input,
      lastListenedAt: new Date()
    })
  },

  async resetProgress(
    userId: string,
    conversationId: string
  ): Promise<void> {
    await progressRepository.delete(userId, conversationId)
  }
}
