import { db } from '@/lib/db';
import { summaries, type Summary, type NewSummary } from '@/lib/db/schema';
import { eq, desc } from 'drizzle-orm';

export const summaryRepository = {
  async create(data: NewSummary): Promise<Summary> {
    const result = await db.insert(summaries).values(data).returning();
    return result[0];
  },

  async findByConversationId(conversationId: string): Promise<Summary[]> {
    return db
      .select()
      .from(summaries)
      .where(eq(summaries.conversationId, conversationId))
      .orderBy(desc(summaries.createdAt));
  },

  async findById(id: string): Promise<Summary | null> {
    const result = await db
      .select()
      .from(summaries)
      .where(eq(summaries.id, id));
    return result[0] ?? null;
  },

  async delete(id: string): Promise<boolean> {
    const result = await db
      .delete(summaries)
      .where(eq(summaries.id, id))
      .returning();
    return result.length > 0;
  }
};
