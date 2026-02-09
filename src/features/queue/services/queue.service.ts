import { queueRepository } from '../repositories/queue.repository';
import { conversationService } from '@/features/conversations/services/conversation.service';
import type { QueueItem } from '@/lib/db/schema';

export const queueService = {
  async getQueue(userId: string): Promise<QueueItem[]> {
    return queueRepository.findByUserId(userId);
  },

  async addToQueue(userId: string, conversationId: string): Promise<QueueItem> {
    // Verify the conversation exists and belongs to the user
    await conversationService.getConversationById(conversationId, userId);

    const maxPosition = await queueRepository.getMaxPosition(userId);

    return queueRepository.create({
      userId,
      conversationId,
      position: maxPosition + 1
    });
  },

  async removeFromQueue(id: string, userId: string): Promise<void> {
    const deleted = await queueRepository.delete(id, userId);
    if (!deleted) {
      throw new Error('Queue item not found');
    }
  },

  async reorderQueue(
    userId: string,
    itemId: string,
    newPosition: number
  ): Promise<void> {
    const items = await queueRepository.findByUserId(userId);
    const item = items.find((i) => i.id === itemId);

    if (!item) {
      throw new Error('Queue item not found');
    }

    if (newPosition < 1 || newPosition > items.length) {
      throw new Error('Invalid position');
    }

    const oldPosition = item.position;
    if (oldPosition === newPosition) return;

    const updates: { id: string; position: number }[] = [];

    for (const qi of items) {
      if (qi.id === itemId) {
        updates.push({ id: qi.id, position: newPosition });
      } else if (oldPosition < newPosition) {
        // Moving down: shift items between old+1..new up by 1
        if (qi.position > oldPosition && qi.position <= newPosition) {
          updates.push({ id: qi.id, position: qi.position - 1 });
        }
      } else {
        // Moving up: shift items between new..old-1 down by 1
        if (qi.position >= newPosition && qi.position < oldPosition) {
          updates.push({ id: qi.id, position: qi.position + 1 });
        }
      }
    }

    await queueRepository.updatePositions(updates);
  },

  async getNextInQueue(userId: string): Promise<QueueItem | null> {
    const items = await queueRepository.findByUserId(userId);
    return items[0] ?? null;
  }
};
