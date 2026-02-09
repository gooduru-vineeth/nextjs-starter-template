import { db } from '@/lib/db';
import {
  aiInteractions,
  type AIInteraction,
  type NewAIInteraction
} from '@/lib/db/schema';
import { eq, desc, and } from 'drizzle-orm';

export const aiInteractionRepository = {
  async create(data: NewAIInteraction): Promise<AIInteraction> {
    const result = await db.insert(aiInteractions).values(data).returning();
    return result[0];
  },

  async findByConversationId(conversationId: string): Promise<AIInteraction[]> {
    return db
      .select()
      .from(aiInteractions)
      .where(eq(aiInteractions.conversationId, conversationId))
      .orderBy(desc(aiInteractions.createdAt));
  },

  async findByType(
    conversationId: string,
    type: string
  ): Promise<AIInteraction[]> {
    return db
      .select()
      .from(aiInteractions)
      .where(
        and(
          eq(aiInteractions.conversationId, conversationId),
          eq(aiInteractions.type, type)
        )
      )
      .orderBy(desc(aiInteractions.createdAt));
  }
};
