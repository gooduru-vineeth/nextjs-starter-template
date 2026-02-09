import { db } from '@/lib/db';
import {
  aiInteractions,
  type AiInteraction,
  type NewAiInteraction
} from '@/lib/db/schema';
import { eq, and, desc } from 'drizzle-orm';

export const aiInteractionRepository = {
  async findByConversation(
    conversationId: string,
    type?: string
  ): Promise<AiInteraction[]> {
    if (type) {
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

    return db
      .select()
      .from(aiInteractions)
      .where(eq(aiInteractions.conversationId, conversationId))
      .orderBy(desc(aiInteractions.createdAt));
  },

  async create(data: NewAiInteraction): Promise<AiInteraction> {
    const result = await db.insert(aiInteractions).values(data).returning();
    return result[0];
  }
};
