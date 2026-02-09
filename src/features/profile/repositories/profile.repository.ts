import { db } from '@/lib/db';
import { users, type User } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export const profileRepository = {
  async findById(id: string): Promise<User | null> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0] ?? null;
  },

  async update(
    id: string,
    data: { name?: string; email?: string }
  ): Promise<User | null> {
    const result = await db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return result[0] ?? null;
  },

  async findByEmail(email: string): Promise<User | null> {
    const result = await db.select().from(users).where(eq(users.email, email));
    return result[0] ?? null;
  }
};
