import { tagRepository } from '../repositories/tag.repository';
import { conversationService } from '@/features/conversations/services/conversation.service';
import { stubProvider } from '@/lib/ai/providers/stub.provider';
import type { Tag } from '@/lib/db/schema';

export const tagService = {
  async autoTag(conversationId: string, userId: string): Promise<Tag[]> {
    const conversation = await conversationService.getConversationById(
      conversationId,
      userId
    );

    // Use stub AI to extract key points as tag names
    const keyPoints = await stubProvider.extractKeyPoints(
      conversation.extractedContent,
      5
    );

    const createdTags: Tag[] = [];

    for (const point of keyPoints) {
      // Take first 3 words as tag name
      const tagName = point
        .split(/\s+/)
        .slice(0, 3)
        .join(' ')
        .replace(/[.!?,;:'"]/g, '')
        .toLowerCase()
        .trim();

      if (tagName.length === 0) continue;

      const tag = await tagRepository.findOrCreate(tagName, 'auto');
      await tagRepository.addToConversation(conversationId, tag.id);
      createdTags.push(tag);
    }

    return createdTags;
  },

  async getConversationTags(conversationId: string): Promise<Tag[]> {
    return tagRepository.findByConversationId(conversationId);
  },

  async addTag(
    conversationId: string,
    name: string,
    type: string
  ): Promise<Tag> {
    const tag = await tagRepository.findOrCreate(name, type);
    await tagRepository.addToConversation(conversationId, tag.id);
    return tag;
  },

  async removeTag(conversationId: string, tagId: string): Promise<void> {
    await tagRepository.removeFromConversation(conversationId, tagId);
  },

  async getAllTags(): Promise<Tag[]> {
    return tagRepository.findAll();
  }
};
