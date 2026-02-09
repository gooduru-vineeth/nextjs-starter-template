import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { settingsService } from '../services/settings.service';
import * as z from 'zod';

const updatePreferencesSchema = z.object({
  defaultVoiceId: z.string().nullable().optional(),
  defaultSpeed: z.number().min(0.5).max(3.0).optional(),
  theme: z.enum(['light', 'dark', 'system']).optional(),
  fontSize: z.number().int().min(12).max(32).optional(),
  fontFamily: z.enum(['system', 'serif', 'sans-serif', 'monospace']).optional(),
  lineSpacing: z.number().min(1.0).max(3.0).optional(),
  dailyGoalMinutes: z.number().int().min(1).max(480).nullable().optional()
});

const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  email: z.string().email().optional()
});

export const settingsController = {
  async getPreferences(): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const preferences = await settingsService.getPreferences(session.userId);
      return NextResponse.json({ preferences });
    } catch {
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  },

  async updatePreferences(request: NextRequest): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const body = await request.json();
      const validated = updatePreferencesSchema.parse(body);

      const preferences = await settingsService.updatePreferences(
        session.userId,
        validated
      );
      return NextResponse.json({ preferences });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: 'Validation failed', details: error.issues },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  },

  async getProfile(): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const profile = await settingsService.getUserProfile(session.userId);
      if (!profile) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
      }

      return NextResponse.json({ profile });
    } catch {
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  },

  async updateProfile(request: NextRequest): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const body = await request.json();
      const validated = updateProfileSchema.parse(body);

      if (!validated.name && !validated.email) {
        return NextResponse.json(
          { error: 'At least one field must be provided' },
          { status: 400 }
        );
      }

      const profile = await settingsService.updateProfile(
        session.userId,
        validated
      );
      return NextResponse.json({ profile });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: 'Validation failed', details: error.issues },
          { status: 400 }
        );
      }
      if (error instanceof Error) {
        if (error.message === 'Email already in use') {
          return NextResponse.json({ error: error.message }, { status: 409 });
        }
        if (error.message === 'User not found') {
          return NextResponse.json({ error: error.message }, { status: 404 });
        }
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  }
};
