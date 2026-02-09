import { summaryRepository } from '../repositories/summary.repository';
import { conversationService } from './conversation.service';
import { stubProvider } from '@/lib/ai/providers/stub.provider';
import type { SummaryLevel } from '@/lib/ai/types';
import type { Summary } from '@/lib/db/schema';

export const summaryService = {
  async generateSummary(
    conversationId: string,
    userId: string,
    level: SummaryLevel,
    customPrompt?: string
  ): Promise<Summary> {
    const conversation = await conversationService.getConversationById(
      conversationId,
      userId
    );

    const content =
      conversation.extractedContent ?? conversation.originalContent;
    if (!content) {
      throw new Error('Conversation has no content to summarize');
    }

    const summaryContent = await stubProvider.summarize(
      content,
      level,
      customPrompt
    );

    return summaryRepository.create({
      conversationId,
      level,
      customPrompt: customPrompt ?? null,
      content: summaryContent
    });
  },

  async getSummaries(
    conversationId: string,
    userId: string
  ): Promise<Summary[]> {
    await conversationService.getConversationById(conversationId, userId);

    return summaryRepository.findByConversationId(conversationId);
  },

  async deleteSummary(summaryId: string, userId: string): Promise<void> {
    const summary = await summaryRepository.findById(summaryId);
    if (!summary) {
      throw new Error('Summary not found');
    }

    await conversationService.getConversationById(
      summary.conversationId,
      userId
    );

    const deleted = await summaryRepository.delete(summaryId);
    if (!deleted) {
      throw new Error('Failed to delete summary');
    }
  }
};
