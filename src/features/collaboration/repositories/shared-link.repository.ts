import { db } from '@/lib/db';
import {
  sharedLinks,
  type SharedLink,
  type NewSharedLink
} from '@/lib/db/schema';
import { eq, sql } from 'drizzle-orm';

export const sharedLinkRepository = {
  async findByToken(token: string): Promise<SharedLink | null> {
    const result = await db
      .select()
      .from(sharedLinks)
      .where(eq(sharedLinks.token, token));
    return result[0] ?? null;
  },

  async findByConversation(conversationId: string): Promise<SharedLink[]> {
    return db
      .select()
      .from(sharedLinks)
      .where(eq(sharedLinks.conversationId, conversationId));
  },

  async create(data: NewSharedLink): Promise<SharedLink> {
    const result = await db.insert(sharedLinks).values(data).returning();
    return result[0];
  },

  async incrementViewCount(id: string): Promise<void> {
    await db
      .update(sharedLinks)
      .set({ viewCount: sql`${sharedLinks.viewCount} + 1` })
      .where(eq(sharedLinks.id, id));
  },

  async deactivate(id: string): Promise<void> {
    await db
      .update(sharedLinks)
      .set({ isActive: false })
      .where(eq(sharedLinks.id, id));
  },

  async findById(id: string): Promise<SharedLink | null> {
    const result = await db
      .select()
      .from(sharedLinks)
      .where(eq(sharedLinks.id, id));
    return result[0] ?? null;
  }
};
