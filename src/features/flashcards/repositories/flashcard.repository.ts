import { db } from '@/lib/db';
import { flashcards, type Flashcard, type NewFlashcard } from '@/lib/db/schema';
import { eq, and, desc } from 'drizzle-orm';

export const flashcardRepository = {
  async create(data: NewFlashcard): Promise<Flashcard> {
    const result = await db.insert(flashcards).values(data).returning();
    return result[0];
  },

  async findByConversationId(
    conversationId: string,
    userId: string
  ): Promise<Flashcard[]> {
    return db
      .select()
      .from(flashcards)
      .where(
        and(
          eq(flashcards.conversationId, conversationId),
          eq(flashcards.userId, userId)
        )
      )
      .orderBy(desc(flashcards.createdAt));
  },

  async delete(id: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(flashcards)
      .where(and(eq(flashcards.id, id), eq(flashcards.userId, userId)))
      .returning();
    return result.length > 0;
  },

  async deleteByConversationId(
    conversationId: string,
    userId: string
  ): Promise<number> {
    const result = await db
      .delete(flashcards)
      .where(
        and(
          eq(flashcards.conversationId, conversationId),
          eq(flashcards.userId, userId)
        )
      )
      .returning();
    return result.length;
  }
};
