import { aiInteractionRepository } from '../repositories/ai-interaction.repository';
import { conversationRepository } from '@/features/conversations/repositories/conversation.repository';
import { summarizationService } from './summarization.service';
import type { SummaryLevel } from '../types';
import type { AiInteraction } from '@/lib/db/schema';

async function verifyConversationOwnership(
  conversationId: string,
  userId: string
): Promise<string> {
  const conversation = await conversationRepository.findById(conversationId);
  if (!conversation) {
    throw new Error('Conversation not found');
  }
  if (conversation.userId !== userId) {
    throw new Error('Not authorized to access this conversation');
  }
  return conversation.extractedContent;
}

export const aiInteractionService = {
  async generateSummary(
    conversationId: string,
    userId: string,
    level: SummaryLevel,
    customInstruction?: string
  ): Promise<AiInteraction> {
    const extractedContent = await verifyConversationOwnership(
      conversationId,
      userId
    );

    const summary = await summarizationService.summarize(
      extractedContent,
      level,
      customInstruction
    );

    const input = level === 'custom' ? (customInstruction ?? level) : level;

    const interaction = await aiInteractionRepository.create({
      conversationId,
      userId,
      type: 'summary',
      input,
      output: summary,
      metadata: { level }
    });

    return interaction;
  },

  async getInteractions(
    conversationId: string,
    userId: string,
    type?: string
  ): Promise<AiInteraction[]> {
    await verifyConversationOwnership(conversationId, userId);
    return aiInteractionRepository.findByConversation(conversationId, type);
  }
};
