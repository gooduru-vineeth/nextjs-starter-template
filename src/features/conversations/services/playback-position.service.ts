import { playbackPositionRepository } from '../repositories/playback-position.repository';
import { conversationRepository } from '../repositories/conversation.repository';
import type { PlaybackPosition } from '@/lib/db/schema';

export const playbackPositionService = {
  async savePosition(
    userId: string,
    conversationId: string,
    data: {
      contentType?: string;
      position: number;
      sentenceIndex?: number;
      paragraphIndex?: number;
      percentage: number;
    }
  ): Promise<PlaybackPosition> {
    const position = await playbackPositionRepository.upsert(
      conversationId,
      userId,
      data
    );

    const status =
      data.percentage >= 98
        ? 'completed'
        : data.percentage > 0
          ? 'in_progress'
          : 'unread';

    await conversationRepository.update(conversationId, {
      readingProgress: Math.round(data.percentage),
      status,
      lastListenedAt: new Date()
    });

    return position;
  },

  async getPosition(
    userId: string,
    conversationId: string
  ): Promise<PlaybackPosition | null> {
    return playbackPositionRepository.findByConversationAndUser(
      conversationId,
      userId
    );
  },

  async getInProgressPositions(userId: string): Promise<PlaybackPosition[]> {
    return playbackPositionRepository.findByUserId(userId);
  }
};
