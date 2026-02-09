import { db } from '@/lib/db'
import {
  conversations,
  Conversation,
  NewConversation,
  contentBlocks,
  ContentBlock,
  NewContentBlock
} from '@/lib/db/schema'
import { and, asc, eq } from 'drizzle-orm'

export const conversationRepository = {
  async findAllByProjectId(projectId: string): Promise<Conversation[]> {
    return db
      .select()
      .from(conversations)
      .where(eq(conversations.projectId, projectId))
      .orderBy(asc(conversations.sortOrder), asc(conversations.createdAt))
  },

  async findById(id: string): Promise<Conversation | null> {
    const result = await db
      .select()
      .from(conversations)
      .where(eq(conversations.id, id))
    return result[0] ?? null
  },

  async findByIdWithBlocks(id: string): Promise<{
    conversation: Conversation
    blocks: ContentBlock[]
  } | null> {
    const conversation = await this.findById(id)
    if (!conversation) return null

    const blocks = await db
      .select()
      .from(contentBlocks)
      .where(eq(contentBlocks.conversationId, id))
      .orderBy(asc(contentBlocks.sortOrder))

    return { conversation, blocks }
  },

  async create(data: NewConversation): Promise<Conversation> {
    const result = await db.insert(conversations).values(data).returning()
    return result[0]
  },

  async update(
    id: string,
    data: Partial<Omit<NewConversation, 'id' | 'userId' | 'projectId'>>
  ): Promise<Conversation | null> {
    const result = await db
      .update(conversations)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(conversations.id, id))
      .returning()
    return result[0] ?? null
  },

  async delete(id: string): Promise<boolean> {
    const result = await db
      .delete(conversations)
      .where(eq(conversations.id, id))
      .returning()
    return result.length > 0
  },

  async insertBlocks(blocks: NewContentBlock[]): Promise<ContentBlock[]> {
    if (blocks.length === 0) return []
    return db.insert(contentBlocks).values(blocks).returning()
  },

  async deleteBlocksByConversationId(conversationId: string): Promise<void> {
    await db
      .delete(contentBlocks)
      .where(eq(contentBlocks.conversationId, conversationId))
  }
}
