import { db } from '@/lib/db';
import { highlights, type Highlight, type NewHighlight } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

export const highlightRepository = {
  async create(data: NewHighlight): Promise<Highlight> {
    const result = await db.insert(highlights).values(data).returning();
    return result[0];
  },

  async findByConversationId(
    conversationId: string,
    userId: string
  ): Promise<Highlight[]> {
    return db
      .select()
      .from(highlights)
      .where(
        and(
          eq(highlights.conversationId, conversationId),
          eq(highlights.userId, userId)
        )
      );
  },

  async update(
    id: string,
    userId: string,
    data: Partial<Pick<NewHighlight, 'color' | 'note'>>
  ): Promise<Highlight | null> {
    const result = await db
      .update(highlights)
      .set(data)
      .where(and(eq(highlights.id, id), eq(highlights.userId, userId)))
      .returning();
    return result[0] ?? null;
  },

  async delete(id: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(highlights)
      .where(and(eq(highlights.id, id), eq(highlights.userId, userId)))
      .returning();
    return result.length > 0;
  }
};
