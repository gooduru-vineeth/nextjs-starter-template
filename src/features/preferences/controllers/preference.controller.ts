import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { preferenceService } from '../services/preference.service';
import * as z from 'zod';

const updatePreferencesSchema = z.object({
  defaultVoiceId: z.string().nullable().optional(),
  defaultSpeed: z.number().min(0.5).max(4.0).optional(),
  defaultLanguage: z.string().min(2).max(10).optional(),
  theme: z.enum(['light', 'dark', 'sepia', 'system']).optional(),
  fontSize: z.number().int().min(12).max(28).optional(),
  lineSpacing: z.number().min(1.0).max(3.0).optional(),
  progressSyncInterval: z.number().int().min(10).max(600).optional()
});

export const preferenceController = {
  async get(_request: NextRequest): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const preferences = await preferenceService.getPreferences(
        session.userId
      );
      return NextResponse.json(preferences);
    } catch (error) {
      if (error instanceof Error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  },

  async update(request: NextRequest): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const body = await request.json();
      const validated = updatePreferencesSchema.parse(body);
      const preferences = await preferenceService.updatePreferences(
        session.userId,
        validated
      );
      return NextResponse.json(preferences);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: 'Validation failed', details: error.issues },
          { status: 400 }
        );
      }
      if (error instanceof Error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  }
};
