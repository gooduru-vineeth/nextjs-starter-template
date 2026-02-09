import { db } from '@/lib/db';
import {
  users,
  User,
  NewUserPreference,
  UserPreference
} from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { userPreferencesRepository } from '../repositories/user-preferences.repository';

interface UpdatePreferencesInput {
  defaultVoiceId?: string | null;
  defaultSpeed?: number;
  theme?: string;
  fontSize?: number;
  fontFamily?: string;
  lineSpacing?: number;
  dailyGoalMinutes?: number | null;
}

interface UpdateProfileInput {
  name?: string;
  email?: string;
}

interface SafeUser {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
}

export const settingsService = {
  async getPreferences(userId: string): Promise<UserPreference> {
    const existing = await userPreferencesRepository.findByUserId(userId);

    if (existing) {
      return existing;
    }

    return userPreferencesRepository.upsert(userId, {});
  },

  async updatePreferences(
    userId: string,
    data: UpdatePreferencesInput
  ): Promise<UserPreference> {
    const updateData: Partial<NewUserPreference> = {};

    if (data.defaultVoiceId !== undefined) {
      updateData.defaultVoiceId = data.defaultVoiceId;
    }
    if (data.defaultSpeed !== undefined) {
      updateData.defaultSpeed = data.defaultSpeed;
    }
    if (data.theme !== undefined) {
      updateData.theme = data.theme;
    }
    if (data.fontSize !== undefined) {
      updateData.fontSize = data.fontSize;
    }
    if (data.fontFamily !== undefined) {
      updateData.fontFamily = data.fontFamily;
    }
    if (data.lineSpacing !== undefined) {
      updateData.lineSpacing = data.lineSpacing;
    }
    if (data.dailyGoalMinutes !== undefined) {
      updateData.dailyGoalMinutes = data.dailyGoalMinutes;
    }

    return userPreferencesRepository.upsert(userId, updateData);
  },

  async getUserProfile(userId: string): Promise<SafeUser | null> {
    const result = await db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        createdAt: users.createdAt
      })
      .from(users)
      .where(eq(users.id, userId));

    return result[0] ?? null;
  },

  async updateProfile(
    userId: string,
    data: UpdateProfileInput
  ): Promise<SafeUser | null> {
    const user = await db.select().from(users).where(eq(users.id, userId));

    if (!user[0]) {
      throw new Error('User not found');
    }

    if (data.email && data.email !== user[0].email) {
      const existingEmail = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, data.email));

      if (existingEmail.length > 0) {
        throw new Error('Email already in use');
      }
    }

    const updateFields: Partial<Pick<User, 'name' | 'email'>> = {};
    if (data.name !== undefined) {
      updateFields.name = data.name;
    }
    if (data.email !== undefined) {
      updateFields.email = data.email;
    }

    const result = await db
      .update(users)
      .set(updateFields)
      .where(eq(users.id, userId))
      .returning({
        id: users.id,
        email: users.email,
        name: users.name,
        createdAt: users.createdAt
      });

    return result[0] ?? null;
  }
};
