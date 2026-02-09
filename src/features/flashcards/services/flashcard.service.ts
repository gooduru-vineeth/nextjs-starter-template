import { flashcardRepository } from '../repositories/flashcard.repository';
import { conversationService } from '@/features/conversations/services/conversation.service';
import { stubProvider } from '@/lib/ai/providers/stub.provider';
import type { Flashcard } from '@/lib/db/schema';

export const flashcardService = {
  async generateFlashcards(
    conversationId: string,
    userId: string
  ): Promise<Flashcard[]> {
    const conversation = await conversationService.getConversationById(
      conversationId,
      userId
    );

    // Delete existing flashcards for this conversation
    await flashcardRepository.deleteByConversationId(conversationId, userId);

    // Use stub AI to extract key points
    const keyPoints = await stubProvider.extractKeyPoints(
      conversation.extractedContent,
      5
    );

    // Create Q&A pairs from key points
    const created: Flashcard[] = [];
    for (const point of keyPoints) {
      const answer = await stubProvider.askQuestion(
        conversation.extractedContent,
        point
      );
      const card = await flashcardRepository.create({
        conversationId,
        userId,
        front: point,
        back: answer
      });
      created.push(card);
    }

    return created;
  },

  async getFlashcards(
    conversationId: string,
    userId: string
  ): Promise<Flashcard[]> {
    // Verify access
    await conversationService.getConversationById(conversationId, userId);
    return flashcardRepository.findByConversationId(conversationId, userId);
  },

  async deleteFlashcard(id: string, userId: string): Promise<void> {
    const deleted = await flashcardRepository.delete(id, userId);
    if (!deleted) {
      throw new Error('Flashcard not found');
    }
  },

  async exportFlashcards(
    conversationId: string,
    userId: string,
    format: 'csv' | 'json'
  ): Promise<string> {
    // Verify access
    await conversationService.getConversationById(conversationId, userId);

    const cards = await flashcardRepository.findByConversationId(
      conversationId,
      userId
    );

    if (format === 'csv') {
      const header = 'front,back';
      const rows = cards.map(
        (c) =>
          `"${c.front.replace(/"/g, '""')}","${c.back.replace(/"/g, '""')}"`
      );
      return [header, ...rows].join('\n');
    }

    return JSON.stringify(
      cards.map((c) => ({ front: c.front, back: c.back })),
      null,
      2
    );
  }
};
