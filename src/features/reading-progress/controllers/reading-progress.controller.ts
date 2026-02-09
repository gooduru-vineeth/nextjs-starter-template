import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { readingProgressService } from '../services/reading-progress.service';
import * as z from 'zod';

const updateProgressSchema = z.object({
  characterOffset: z.number().int().min(0),
  paragraphIndex: z.number().int().min(0),
  percentComplete: z.number().min(0).max(100),
  playbackSpeed: z.number().min(0.5).max(4.0),
  voiceId: z.string().nullable()
});

export const readingProgressController = {
  async getProgress(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id } = await params;
      const progress = await readingProgressService.getProgress(
        id,
        session.userId
      );

      return NextResponse.json({ data: progress ?? null });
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

  async updateProgress(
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
      const validated = updateProgressSchema.parse(body);

      const progress = await readingProgressService.updateProgress(
        id,
        session.userId,
        validated
      );

      return NextResponse.json({ data: progress });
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

  async getProjectProgress(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id: projectId } = await params;
      const progressList = await readingProgressService.getProgressForProject(
        projectId,
        session.userId
      );

      return NextResponse.json({ data: progressList });
    } catch (error) {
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
