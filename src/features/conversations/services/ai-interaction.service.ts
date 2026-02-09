import { aiInteractionRepository } from '../repositories/ai-interaction.repository';
import { conversationService } from './conversation.service';
import { stubProvider } from '@/lib/ai/providers/stub.provider';
import type { AIInteraction } from '@/lib/db/schema';

export const aiInteractionService = {
  async askQuestion(
    conversationId: string,
    userId: string,
    question: string
  ): Promise<AIInteraction> {
    const conversation = await conversationService.getConversationById(
      conversationId,
      userId
    );

    const content =
      conversation.extractedContent ?? conversation.originalContent;
    const response = await stubProvider.askQuestion(content, question);

    return aiInteractionRepository.create({
      conversationId,
      userId,
      type: 'question',
      prompt: question,
      response
    });
  },

  async extractKeyPoints(
    conversationId: string,
    userId: string,
    count?: number
  ): Promise<AIInteraction> {
    const conversation = await conversationService.getConversationById(
      conversationId,
      userId
    );

    const content =
      conversation.extractedContent ?? conversation.originalContent;
    const keyPoints = await stubProvider.extractKeyPoints(content, count);
    const response = keyPoints
      .map((point, index) => `${index + 1}. ${point}`)
      .join('\n');

    return aiInteractionRepository.create({
      conversationId,
      userId,
      type: 'key_points',
      prompt: `Extract ${count ?? 5} key points`,
      response
    });
  },

  async generateGlossary(
    conversationId: string,
    userId: string
  ): Promise<AIInteraction> {
    const conversation = await conversationService.getConversationById(
      conversationId,
      userId
    );

    const content =
      conversation.extractedContent ?? conversation.originalContent;
    const terms = await stubProvider.extractKeyPoints(content, 10);
    const glossaryEntries = terms
      .map((term) => {
        const trimmed = term.trim();
        const firstWord = trimmed.split(' ')[0] ?? trimmed;
        return `**${firstWord}**: ${trimmed}`;
      })
      .sort((a, b) => a.localeCompare(b))
      .join('\n');

    return aiInteractionRepository.create({
      conversationId,
      userId,
      type: 'glossary',
      prompt: 'Generate glossary',
      response: glossaryEntries
    });
  },

  async translate(
    conversationId: string,
    userId: string,
    targetLanguage: string
  ): Promise<AIInteraction> {
    const conversation = await conversationService.getConversationById(
      conversationId,
      userId
    );

    const content =
      conversation.extractedContent ?? conversation.originalContent;
    const response = await stubProvider.translate(content, targetLanguage);

    return aiInteractionRepository.create({
      conversationId,
      userId,
      type: 'translation',
      prompt: `Translate to ${targetLanguage}`,
      response
    });
  },

  async simplify(
    conversationId: string,
    userId: string,
    level: string
  ): Promise<AIInteraction> {
    const conversation = await conversationService.getConversationById(
      conversationId,
      userId
    );

    const content =
      conversation.extractedContent ?? conversation.originalContent;
    const response = await stubProvider.simplify(content, level);

    return aiInteractionRepository.create({
      conversationId,
      userId,
      type: 'simplification',
      prompt: `Simplify to ${level} level`,
      response
    });
  },

  async getInteractions(
    conversationId: string,
    userId: string
  ): Promise<AIInteraction[]> {
    await conversationService.getConversationById(conversationId, userId);

    return aiInteractionRepository.findByConversationId(conversationId);
  },

  async getInteractionsByType(
    conversationId: string,
    userId: string,
    type: string
  ): Promise<AIInteraction[]> {
    await conversationService.getConversationById(conversationId, userId);

    return aiInteractionRepository.findByType(conversationId, type);
  }
};
