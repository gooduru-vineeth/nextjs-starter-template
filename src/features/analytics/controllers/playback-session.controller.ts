import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { playbackSessionRepository } from '../repositories/playback-session.repository';
import * as z from 'zod';

const createSessionSchema = z.object({
  conversationId: z.string().uuid(),
  startOffset: z.number().int().min(0).optional()
});

const endSessionSchema = z.object({
  endOffset: z.number().int().min(0)
});

export const playbackSessionController = {
  async startSession(request: NextRequest): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const body = await request.json();
      const validated = createSessionSchema.parse(body);

      const playbackSession = await playbackSessionRepository.create({
        conversationId: validated.conversationId,
        userId: session.userId,
        startOffset: validated.startOffset ?? 0
      });

      return NextResponse.json({ data: playbackSession }, { status: 201 });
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
  },

  async endSession(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id } = await params;
      const body = await request.json();
      const validated = endSessionSchema.parse(body);

      const playbackSession = await playbackSessionRepository.endSession(
        id,
        validated.endOffset
      );

      if (!playbackSession) {
        return NextResponse.json(
          { error: 'Session not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({ data: playbackSession });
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
