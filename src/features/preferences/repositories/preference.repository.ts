import { db } from '@/lib/db';
import {
  userPreferences,
  type UserPreference,
  type NewUserPreference
} from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export const preferenceRepository = {
  async findByUserId(userId: string): Promise<UserPreference | null> {
    const result = await db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId));
    return result[0] ?? null;
  },

  async upsert(
    userId: string,
    data: Partial<NewUserPreference>
  ): Promise<UserPreference> {
    const result = await db
      .insert(userPreferences)
      .values({ ...data, userId, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: [userPreferences.userId],
        set: { ...data, updatedAt: new Date() }
      })
      .returning();
    return result[0];
  }
};
