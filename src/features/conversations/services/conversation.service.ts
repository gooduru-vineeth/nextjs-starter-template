import { Conversation, ContentBlock } from '@/lib/db/schema'

import { conversationRepository } from '../repositories/conversation.repository'

interface CreateConversationInput {
  title: string
  sourceType: 'text' | 'upload' | 'url'
  sourceUrl?: string
  sourceFileName?: string
  sourceMimeType?: string
}

interface UpdateConversationInput {
  title?: string
  sortOrder?: number
}

export const conversationService = {
  async listByProject(
    projectId: string,
    userId: string
  ): Promise<Conversation[]> {
    const convos =
      await conversationRepository.findAllByProjectId(projectId)
    return convos.filter((c) => c.userId === userId)
  },

  async getConversation(
    id: string,
    userId: string
  ): Promise<{ conversation: Conversation; blocks: ContentBlock[] }> {
    const result = await conversationRepository.findByIdWithBlocks(id)
    if (!result) throw new Error('Conversation not found')
    if (result.conversation.userId !== userId) throw new Error('Forbidden')
    return result
  },

  async createConversation(
    projectId: string,
    userId: string,
    input: CreateConversationInput
  ): Promise<Conversation> {
    return conversationRepository.create({
      projectId,
      userId,
      title: input.title,
      sourceType: input.sourceType,
      sourceUrl: input.sourceUrl,
      sourceFileName: input.sourceFileName,
      sourceMimeType: input.sourceMimeType,
      status: 'processing'
    })
  },

  async updateConversation(
    id: string,
    userId: string,
    input: UpdateConversationInput
  ): Promise<Conversation> {
    const conversation = await conversationRepository.findById(id)
    if (!conversation) throw new Error('Conversation not found')
    if (conversation.userId !== userId) throw new Error('Forbidden')

    const updated = await conversationRepository.update(id, input)
    if (!updated) throw new Error('Update failed')
    return updated
  },

  async deleteConversation(id: string, userId: string): Promise<void> {
    const conversation = await conversationRepository.findById(id)
    if (!conversation) throw new Error('Conversation not found')
    if (conversation.userId !== userId) throw new Error('Forbidden')

    await conversationRepository.delete(id)
  },

  async markReady(
    id: string,
    wordCount: number,
    estimatedReadTime: number
  ): Promise<void> {
    await conversationRepository.update(id, {
      status: 'ready',
      wordCount,
      estimatedReadTime,
      errorMessage: null
    })
  },

  async markError(id: string, errorMessage: string): Promise<void> {
    await conversationRepository.update(id, {
      status: 'error',
      errorMessage
    })
  }
}
