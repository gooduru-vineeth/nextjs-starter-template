import { db } from '@/lib/db';
import { bookmarks, type Bookmark, type NewBookmark } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

export const bookmarkRepository = {
  async create(data: NewBookmark): Promise<Bookmark> {
    const result = await db.insert(bookmarks).values(data).returning();
    return result[0];
  },

  async findByConversationId(
    conversationId: string,
    userId: string
  ): Promise<Bookmark[]> {
    return db
      .select()
      .from(bookmarks)
      .where(
        and(
          eq(bookmarks.conversationId, conversationId),
          eq(bookmarks.userId, userId)
        )
      );
  },

  async update(
    id: string,
    userId: string,
    data: Partial<Pick<NewBookmark, 'position' | 'label'>>
  ): Promise<Bookmark | null> {
    const result = await db
      .update(bookmarks)
      .set(data)
      .where(and(eq(bookmarks.id, id), eq(bookmarks.userId, userId)))
      .returning();
    return result[0] ?? null;
  },

  async delete(id: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(bookmarks)
      .where(and(eq(bookmarks.id, id), eq(bookmarks.userId, userId)))
      .returning();
    return result.length > 0;
  }
};
