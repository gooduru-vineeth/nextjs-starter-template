import { db } from '@/lib/db';
import {
  userPreferences,
  UserPreference,
  NewUserPreference
} from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export const userPreferencesRepository = {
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
    const existing = await this.findByUserId(userId);

    if (existing) {
      const result = await db
        .update(userPreferences)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(userPreferences.userId, userId))
        .returning();

      return result[0];
    }

    const result = await db
      .insert(userPreferences)
      .values({ ...data, userId })
      .returning();

    return result[0];
  }
};
