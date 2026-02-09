import { NextRequest, NextResponse } from 'next/server';
import { summaryService } from '../services/summary.service';
import { getSession } from '@/lib/auth/session';
import * as z from 'zod';

const generateSummarySchema = z.object({
  level: z.enum(['brief', 'medium', 'detailed', 'custom']),
  customPrompt: z.string().min(1).optional()
});

function errorResponse(error: unknown): NextResponse {
  if (error instanceof z.ZodError) {
    return NextResponse.json(
      { error: 'Validation failed', details: error.issues },
      { status: 400 }
    );
  }
  if (error instanceof Error) {
    if (error.message.toLowerCase().includes('not found')) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}

export const summaryController = {
  async generateSummary(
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
      const validated = generateSummarySchema.parse(body);

      const summary = await summaryService.generateSummary(
        id,
        session.userId,
        validated.level,
        validated.customPrompt
      );

      return NextResponse.json({ summary }, { status: 201 });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async listSummaries(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id } = await params;
      const summaries = await summaryService.getSummaries(id, session.userId);

      return NextResponse.json({ summaries });
    } catch (error) {
      return errorResponse(error);
    }
  }
};
