import { db } from '@/lib/db'
import {
  playbackProgress,
  PlaybackProgress,
  NewPlaybackProgress
} from '@/lib/db/schema'
import { and, eq } from 'drizzle-orm'

export const progressRepository = {
  async findByUserAndConversation(
    userId: string,
    conversationId: string
  ): Promise<PlaybackProgress | null> {
    const result = await db
      .select()
      .from(playbackProgress)
      .where(
        and(
          eq(playbackProgress.userId, userId),
          eq(playbackProgress.conversationId, conversationId)
        )
      )
    return result[0] ?? null
  },

  async upsert(
    userId: string,
    conversationId: string,
    data: Partial<Omit<NewPlaybackProgress, 'id' | 'userId' | 'conversationId'>>
  ): Promise<PlaybackProgress> {
    const existing = await this.findByUserAndConversation(
      userId,
      conversationId
    )

    if (existing) {
      const result = await db
        .update(playbackProgress)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(playbackProgress.id, existing.id))
        .returning()
      return result[0]
    }

    const result = await db
      .insert(playbackProgress)
      .values({
        userId,
        conversationId,
        ...data
      })
      .returning()
    return result[0]
  },

  async delete(
    userId: string,
    conversationId: string
  ): Promise<boolean> {
    const result = await db
      .delete(playbackProgress)
      .where(
        and(
          eq(playbackProgress.userId, userId),
          eq(playbackProgress.conversationId, conversationId)
        )
      )
      .returning()
    return result.length > 0
  }
}
