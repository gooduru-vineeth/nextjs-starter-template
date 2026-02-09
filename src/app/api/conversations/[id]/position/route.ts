import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { playbackPositionService } from '@/features/conversations/services/playback-position.service';
import * as z from 'zod';

const updatePositionSchema = z.object({
  contentType: z.string().optional(),
  position: z.number().int().min(0),
  sentenceIndex: z.number().int().min(0).optional(),
  paragraphIndex: z.number().int().min(0).optional(),
  percentage: z.number().min(0).max(100)
});

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const position = await playbackPositionService.getPosition(
      session.userId,
      id
    );

    return NextResponse.json({ position });
  } catch {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(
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
    const validated = updatePositionSchema.parse(body);

    const position = await playbackPositionService.savePosition(
      session.userId,
      id,
      validated
    );

    return NextResponse.json({ position });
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
}
