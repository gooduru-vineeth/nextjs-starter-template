import { db } from '@/lib/db';
import {
  annotations,
  type Annotation,
  type NewAnnotation
} from '@/lib/db/schema';
import { eq, and, asc } from 'drizzle-orm';

export const annotationRepository = {
  async findByConversation(
    conversationId: string,
    userId: string
  ): Promise<Annotation[]> {
    return db
      .select()
      .from(annotations)
      .where(
        and(
          eq(annotations.conversationId, conversationId),
          eq(annotations.userId, userId)
        )
      )
      .orderBy(asc(annotations.startOffset));
  },

  async findById(id: string): Promise<Annotation | null> {
    const result = await db
      .select()
      .from(annotations)
      .where(eq(annotations.id, id));
    return result[0] ?? null;
  },

  async create(data: NewAnnotation): Promise<Annotation> {
    const result = await db.insert(annotations).values(data).returning();
    return result[0];
  },

  async update(
    id: string,
    data: Partial<NewAnnotation>
  ): Promise<Annotation | null> {
    const result = await db
      .update(annotations)
      .set(data)
      .where(eq(annotations.id, id))
      .returning();
    return result[0] ?? null;
  },

  async delete(id: string): Promise<boolean> {
    const result = await db
      .delete(annotations)
      .where(eq(annotations.id, id))
      .returning();
    return result.length > 0;
  }
};
