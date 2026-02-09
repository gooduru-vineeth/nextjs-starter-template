import { readingProgressRepository } from '../repositories/reading-progress.repository';
import type { ReadingProgress } from '@/lib/db/schema';

interface UpdateProgressData {
  characterOffset: number;
  paragraphIndex: number;
  percentComplete: number;
  playbackSpeed: number;
  voiceId: string | null;
}

export const readingProgressService = {
  async getProgress(
    conversationId: string,
    userId: string
  ): Promise<ReadingProgress | null> {
    return readingProgressRepository.findByConversationAndUser(
      conversationId,
      userId
    );
  },

  async updateProgress(
    conversationId: string,
    userId: string,
    data: UpdateProgressData
  ): Promise<ReadingProgress> {
    const clampedPercent = Math.min(100, Math.max(0, data.percentComplete));

    return readingProgressRepository.upsert({
      conversationId,
      userId,
      characterOffset: data.characterOffset,
      paragraphIndex: data.paragraphIndex,
      percentComplete: clampedPercent,
      playbackSpeed: data.playbackSpeed,
      voiceId: data.voiceId
    });
  },

  async getProgressForProject(
    projectId: string,
    userId: string
  ): Promise<ReadingProgress[]> {
    return readingProgressRepository.findAllByProjectAndUser(projectId, userId);
  }
};
