import {
  conversationRepository,
  type ConversationFilters,
  type ConversationWithProject
} from '../repositories/conversation.repository';
import { contentExtractionService } from './content-extraction.service';
import { projectRepository } from '@/features/projects/repositories/project.repository';
import type { Conversation } from '@/lib/db/schema';

interface CreateFromTextInput {
  userId: string;
  projectId: string;
  text: string;
  title?: string;
}

interface CreateFromUrlInput {
  userId: string;
  projectId: string;
  url: string;
}

interface CreateFromFileInput {
  userId: string;
  projectId: string;
  buffer: Buffer;
  filename: string;
  mimeType: string;
}

interface UpdateConversationInput {
  title?: string;
  status?: string;
  voiceId?: string;
  playbackSpeed?: number;
  readingProgress?: number;
}

export const conversationService = {
  async createFromText(input: CreateFromTextInput): Promise<Conversation> {
    const extracted = await contentExtractionService.extractFromText(
      input.text
    );

    return conversationRepository.create({
      projectId: input.projectId,
      userId: input.userId,
      title: input.title || extracted.title,
      sourceType: 'paste',
      originalContent: input.text,
      extractedContent: extracted.content,
      contentLanguage: extracted.language
    });
  },

  async createFromUrl(input: CreateFromUrlInput): Promise<Conversation> {
    const extracted = await contentExtractionService.extractFromUrl(input.url);

    return conversationRepository.create({
      projectId: input.projectId,
      userId: input.userId,
      title: extracted.title,
      sourceType: 'url',
      sourceUrl: input.url,
      originalContent: extracted.content,
      extractedContent: extracted.content,
      contentLanguage: extracted.language
    });
  },

  async createFromFile(input: CreateFromFileInput): Promise<Conversation> {
    const extracted = await contentExtractionService.extractFromFile(
      input.buffer,
      input.filename,
      input.mimeType
    );

    return conversationRepository.create({
      projectId: input.projectId,
      userId: input.userId,
      title: extracted.title,
      sourceType: 'upload',
      sourceFilename: input.filename,
      originalContent: extracted.content,
      extractedContent: extracted.content,
      contentLanguage: extracted.language
    });
  },

  async getConversationsByProject(
    projectId: string,
    userId: string,
    filters?: ConversationFilters
  ): Promise<Conversation[]> {
    const project = await projectRepository.findByIdAndUserId(
      projectId,
      userId
    );
    if (!project) {
      throw new Error('Project not found');
    }

    return conversationRepository.findByProjectId(projectId, filters);
  },

  async getConversationsByUser(
    userId: string,
    filters?: ConversationFilters
  ): Promise<Conversation[]> {
    return conversationRepository.findByUserId(userId, filters);
  },

  async getConversationById(id: string, userId: string): Promise<Conversation> {
    const conversation = await conversationRepository.findByIdAndUserId(
      id,
      userId
    );
    if (!conversation) {
      throw new Error('Conversation not found');
    }
    return conversation;
  },

  async updateConversation(
    id: string,
    userId: string,
    data: UpdateConversationInput
  ): Promise<Conversation> {
    const conversation = await conversationRepository.findByIdAndUserId(
      id,
      userId
    );
    if (!conversation) {
      throw new Error('Conversation not found');
    }

    const updated = await conversationRepository.update(id, data);
    if (!updated) {
      throw new Error('Failed to update conversation');
    }
    return updated;
  },

  async deleteConversation(id: string, userId: string): Promise<void> {
    const conversation = await conversationRepository.findByIdAndUserId(
      id,
      userId
    );
    if (!conversation) {
      throw new Error('Conversation not found');
    }

    const deleted = await conversationRepository.delete(id);
    if (!deleted) {
      throw new Error('Failed to delete conversation');
    }
  },

  async archiveConversation(id: string, userId: string): Promise<Conversation> {
    const conversation = await conversationRepository.findByIdAndUserId(
      id,
      userId
    );
    if (!conversation) {
      throw new Error('Conversation not found');
    }

    const updated = await conversationRepository.update(id, {
      isArchived: true
    });
    if (!updated) {
      throw new Error('Failed to archive conversation');
    }
    return updated;
  },

  async moveConversation(
    id: string,
    userId: string,
    newProjectId: string
  ): Promise<Conversation> {
    const conversation = await conversationRepository.findByIdAndUserId(
      id,
      userId
    );
    if (!conversation) {
      throw new Error('Conversation not found');
    }

    const targetProject = await projectRepository.findByIdAndUserId(
      newProjectId,
      userId
    );
    if (!targetProject) {
      throw new Error('Target project not found');
    }

    const updated = await conversationRepository.update(id, {
      projectId: newProjectId
    });
    if (!updated) {
      throw new Error('Failed to move conversation');
    }
    return updated;
  },

  async searchConversations(
    userId: string,
    query: string
  ): Promise<ConversationWithProject[]> {
    if (!query || query.trim().length === 0) {
      return [];
    }
    return conversationRepository.searchByContent(userId, query.trim());
  }
};
