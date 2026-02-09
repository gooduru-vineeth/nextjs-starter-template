import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { profileService } from '../services/profile.service';
import * as z from 'zod';

const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  email: z.string().email().optional()
});

export const profileController = {
  async get(_request: NextRequest): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const profile = await profileService.getProfile(session.userId);
      return NextResponse.json(profile);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'User not found') {
          return NextResponse.json({ error: error.message }, { status: 404 });
        }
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
      const validated = updateProfileSchema.parse(body);
      const profile = await profileService.updateProfile(
        session.userId,
        validated
      );
      return NextResponse.json(profile);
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
