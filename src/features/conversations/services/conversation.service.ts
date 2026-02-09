import { conversationRepository } from '../repositories/conversation.repository';
import { projectRepository } from '@/features/projects/repositories/project.repository';
import type {
  CreateConversationInput,
  UpdateConversationInput
} from '../types';
import type { Conversation } from '@/lib/db/schema';

async function verifyProjectOwnership(
  projectId: string,
  userId: string
): Promise<void> {
  const project = await projectRepository.findById(projectId);
  if (!project) {
    throw new Error('Project not found');
  }
  if (project.userId !== userId) {
    throw new Error('Not authorized to access this project');
  }
}

async function verifyConversationOwnership(
  conversationId: string,
  userId: string
): Promise<Conversation> {
  const conversation = await conversationRepository.findById(conversationId);
  if (!conversation) {
    throw new Error('Conversation not found');
  }
  if (conversation.userId !== userId) {
    throw new Error('Not authorized to access this conversation');
  }
  return conversation;
}

export const conversationService = {
  async listConversations(
    projectId: string,
    userId: string
  ): Promise<Conversation[]> {
    await verifyProjectOwnership(projectId, userId);
    return conversationRepository.findAllByProjectId(projectId);
  },

  async getConversation(id: string, userId: string): Promise<Conversation> {
    return verifyConversationOwnership(id, userId);
  },

  async createConversation(
    userId: string,
    input: CreateConversationInput
  ): Promise<Conversation> {
    await verifyProjectOwnership(input.projectId, userId);

    // TODO: Check conversation count for free tier limit (10 conversations per project)
    const _count = await conversationRepository.countByProjectId(
      input.projectId
    );

    return conversationRepository.create({
      projectId: input.projectId,
      userId,
      title: input.title,
      sourceType: input.sourceType,
      sourceUrl: input.sourceUrl,
      originalContent: input.originalContent,
      extractedContent: input.extractedContent,
      structuredContent: input.structuredContent,
      language: input.language
    });
  },

  async updateConversation(
    id: string,
    userId: string,
    input: UpdateConversationInput
  ): Promise<Conversation> {
    await verifyConversationOwnership(id, userId);

    const updated = await conversationRepository.update(id, input);
    if (!updated) {
      throw new Error('Failed to update conversation');
    }
    return updated;
  },

  async deleteConversation(id: string, userId: string): Promise<boolean> {
    await verifyConversationOwnership(id, userId);
    return conversationRepository.delete(id);
  },

  async moveConversation(
    id: string,
    userId: string,
    newProjectId: string
  ): Promise<Conversation> {
    const conversation = await verifyConversationOwnership(id, userId);

    // Verify ownership of source project
    await verifyProjectOwnership(conversation.projectId, userId);

    // Verify ownership of target project
    await verifyProjectOwnership(newProjectId, userId);

    const moved = await conversationRepository.moveTo(id, newProjectId);
    if (!moved) {
      throw new Error('Failed to move conversation');
    }
    return moved;
  }
};
