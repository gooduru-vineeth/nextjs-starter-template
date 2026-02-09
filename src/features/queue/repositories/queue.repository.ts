import { db } from '@/lib/db';
import { queueItems, type QueueItem, type NewQueueItem } from '@/lib/db/schema';
import { eq, and, asc, max } from 'drizzle-orm';

export const queueRepository = {
  async findByUserId(userId: string): Promise<QueueItem[]> {
    return db
      .select()
      .from(queueItems)
      .where(eq(queueItems.userId, userId))
      .orderBy(asc(queueItems.position));
  },

  async create(data: NewQueueItem): Promise<QueueItem> {
    const result = await db.insert(queueItems).values(data).returning();
    return result[0];
  },

  async delete(id: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(queueItems)
      .where(and(eq(queueItems.id, id), eq(queueItems.userId, userId)))
      .returning();
    return result.length > 0;
  },

  async getMaxPosition(userId: string): Promise<number> {
    const result = await db
      .select({ maxPos: max(queueItems.position) })
      .from(queueItems)
      .where(eq(queueItems.userId, userId));
    return result[0]?.maxPos ?? 0;
  },

  async updatePositions(
    items: { id: string; position: number }[]
  ): Promise<void> {
    await db.transaction(async (tx) => {
      for (const item of items) {
        await tx
          .update(queueItems)
          .set({ position: item.position })
          .where(eq(queueItems.id, item.id));
      }
    });
  },

  async findById(id: string, userId: string): Promise<QueueItem | null> {
    const result = await db
      .select()
      .from(queueItems)
      .where(and(eq(queueItems.id, id), eq(queueItems.userId, userId)));
    return result[0] ?? null;
  }
};
