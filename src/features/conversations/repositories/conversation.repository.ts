import { db } from '@/lib/db';
import {
  conversations,
  type Conversation,
  type NewConversation
} from '@/lib/db/schema';
import { eq, desc, count } from 'drizzle-orm';

export const conversationRepository = {
  async findAllByProjectId(projectId: string): Promise<Conversation[]> {
    return db
      .select()
      .from(conversations)
      .where(eq(conversations.projectId, projectId))
      .orderBy(desc(conversations.isStarred), desc(conversations.updatedAt));
  },

  async findById(id: string): Promise<Conversation | null> {
    const result = await db
      .select()
      .from(conversations)
      .where(eq(conversations.id, id));
    return result[0] ?? null;
  },

  async create(data: NewConversation): Promise<Conversation> {
    const result = await db.insert(conversations).values(data).returning();
    return result[0];
  },

  async update(
    id: string,
    data: Partial<NewConversation>
  ): Promise<Conversation | null> {
    const result = await db
      .update(conversations)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(conversations.id, id))
      .returning();
    return result[0] ?? null;
  },

  async delete(id: string): Promise<boolean> {
    const result = await db
      .delete(conversations)
      .where(eq(conversations.id, id))
      .returning();
    return result.length > 0;
  },

  async countByProjectId(projectId: string): Promise<number> {
    const result = await db
      .select({ value: count() })
      .from(conversations)
      .where(eq(conversations.projectId, projectId));
    return result[0]?.value ?? 0;
  },

  async moveTo(id: string, newProjectId: string): Promise<Conversation | null> {
    const result = await db
      .update(conversations)
      .set({ projectId: newProjectId, updatedAt: new Date() })
      .where(eq(conversations.id, id))
      .returning();
    return result[0] ?? null;
  }
};
