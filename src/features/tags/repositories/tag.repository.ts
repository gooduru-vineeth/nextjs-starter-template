import { db } from '@/lib/db';
import { tags, conversationTags, type Tag } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

export const tagRepository = {
  async findOrCreate(name: string, type: string): Promise<Tag> {
    const normalizedName = name.toLowerCase().trim();

    const existing = await db
      .select()
      .from(tags)
      .where(eq(tags.name, normalizedName));

    if (existing[0]) {
      return existing[0];
    }

    const result = await db
      .insert(tags)
      .values({ name: normalizedName, type })
      .returning();
    return result[0];
  },

  async findAll(): Promise<Tag[]> {
    return db.select().from(tags);
  },

  async addToConversation(
    conversationId: string,
    tagId: string
  ): Promise<void> {
    // Check if association already exists
    const existing = await db
      .select()
      .from(conversationTags)
      .where(
        and(
          eq(conversationTags.conversationId, conversationId),
          eq(conversationTags.tagId, tagId)
        )
      );

    if (existing.length > 0) return;

    await db.insert(conversationTags).values({ conversationId, tagId });
  },

  async removeFromConversation(
    conversationId: string,
    tagId: string
  ): Promise<void> {
    await db
      .delete(conversationTags)
      .where(
        and(
          eq(conversationTags.conversationId, conversationId),
          eq(conversationTags.tagId, tagId)
        )
      );
  },

  async findByConversationId(conversationId: string): Promise<Tag[]> {
    const result = await db
      .select({
        id: tags.id,
        name: tags.name,
        type: tags.type,
        createdAt: tags.createdAt
      })
      .from(conversationTags)
      .innerJoin(tags, eq(conversationTags.tagId, tags.id))
      .where(eq(conversationTags.conversationId, conversationId));

    return result;
  }
};
