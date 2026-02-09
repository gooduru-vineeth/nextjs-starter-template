import { db } from '@/lib/db';
import {
  sharedLinks,
  type SharedLink,
  type NewSharedLink
} from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

export const sharedLinkRepository = {
  async create(data: NewSharedLink): Promise<SharedLink> {
    const result = await db.insert(sharedLinks).values(data).returning();
    return result[0];
  },

  async findByToken(token: string): Promise<SharedLink | null> {
    const result = await db
      .select()
      .from(sharedLinks)
      .where(eq(sharedLinks.token, token));
    return result[0] ?? null;
  },

  async findByConversationId(conversationId: string): Promise<SharedLink[]> {
    return db
      .select()
      .from(sharedLinks)
      .where(eq(sharedLinks.conversationId, conversationId));
  },

  async deactivate(id: string): Promise<boolean> {
    const result = await db
      .update(sharedLinks)
      .set({ isActive: false })
      .where(eq(sharedLinks.id, id))
      .returning();
    return result.length > 0;
  },

  async delete(id: string): Promise<boolean> {
    const result = await db
      .delete(sharedLinks)
      .where(eq(sharedLinks.id, id))
      .returning();
    return result.length > 0;
  },

  async findById(id: string): Promise<SharedLink | null> {
    const result = await db
      .select()
      .from(sharedLinks)
      .where(eq(sharedLinks.id, id));
    return result[0] ?? null;
  }
};
