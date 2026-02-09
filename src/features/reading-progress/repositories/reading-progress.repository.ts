import { db } from '@/lib/db';
import {
  readingProgress,
  conversations,
  type ReadingProgress
} from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

interface UpsertProgressData {
  conversationId: string;
  userId: string;
  characterOffset: number;
  paragraphIndex: number;
  percentComplete: number;
  playbackSpeed: number;
  voiceId: string | null;
}

export const readingProgressRepository = {
  async findByConversationAndUser(
    conversationId: string,
    userId: string
  ): Promise<ReadingProgress | null> {
    const result = await db
      .select()
      .from(readingProgress)
      .where(
        and(
          eq(readingProgress.conversationId, conversationId),
          eq(readingProgress.userId, userId)
        )
      );
    return result[0] ?? null;
  },

  async upsert(data: UpsertProgressData): Promise<ReadingProgress> {
    const result = await db
      .insert(readingProgress)
      .values({
        conversationId: data.conversationId,
        userId: data.userId,
        characterOffset: data.characterOffset,
        paragraphIndex: data.paragraphIndex,
        percentComplete: data.percentComplete,
        playbackSpeed: data.playbackSpeed,
        voiceId: data.voiceId,
        updatedAt: new Date()
      })
      .onConflictDoUpdate({
        target: [readingProgress.conversationId, readingProgress.userId],
        set: {
          characterOffset: data.characterOffset,
          paragraphIndex: data.paragraphIndex,
          percentComplete: data.percentComplete,
          playbackSpeed: data.playbackSpeed,
          voiceId: data.voiceId,
          updatedAt: new Date()
        }
      })
      .returning();
    return result[0];
  },

  async findAllByProjectAndUser(
    projectId: string,
    userId: string
  ): Promise<ReadingProgress[]> {
    const result = await db
      .select({
        id: readingProgress.id,
        conversationId: readingProgress.conversationId,
        userId: readingProgress.userId,
        characterOffset: readingProgress.characterOffset,
        paragraphIndex: readingProgress.paragraphIndex,
        percentComplete: readingProgress.percentComplete,
        playbackSpeed: readingProgress.playbackSpeed,
        voiceId: readingProgress.voiceId,
        updatedAt: readingProgress.updatedAt
      })
      .from(readingProgress)
      .innerJoin(
        conversations,
        eq(readingProgress.conversationId, conversations.id)
      )
      .where(
        and(
          eq(conversations.projectId, projectId),
          eq(readingProgress.userId, userId)
        )
      );
    return result;
  }
};
