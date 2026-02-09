import { db } from '@/lib/db';
import {
  playbackPositions,
  type PlaybackPosition,
  type NewPlaybackPosition
} from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

export const playbackPositionRepository = {
  async findByConversationAndUser(
    conversationId: string,
    userId: string
  ): Promise<PlaybackPosition | null> {
    const result = await db
      .select()
      .from(playbackPositions)
      .where(
        and(
          eq(playbackPositions.conversationId, conversationId),
          eq(playbackPositions.userId, userId)
        )
      );
    return result[0] ?? null;
  },

  async upsert(
    conversationId: string,
    userId: string,
    data: {
      contentType?: string;
      position: number;
      sentenceIndex?: number;
      paragraphIndex?: number;
      percentage: number;
    }
  ): Promise<PlaybackPosition> {
    const existing = await this.findByConversationAndUser(
      conversationId,
      userId
    );

    if (existing) {
      const result = await db
        .update(playbackPositions)
        .set({
          ...data,
          updatedAt: new Date()
        })
        .where(eq(playbackPositions.id, existing.id))
        .returning();
      return result[0];
    }

    const result = await db
      .insert(playbackPositions)
      .values({
        conversationId,
        userId,
        contentType: data.contentType ?? 'original',
        position: data.position,
        sentenceIndex: data.sentenceIndex,
        paragraphIndex: data.paragraphIndex,
        percentage: data.percentage
      })
      .returning();
    return result[0];
  },

  async findByUserId(userId: string): Promise<PlaybackPosition[]> {
    return db
      .select()
      .from(playbackPositions)
      .where(eq(playbackPositions.userId, userId));
  }
};
