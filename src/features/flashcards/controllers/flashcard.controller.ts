import { NextRequest, NextResponse } from 'next/server';
import { flashcardService } from '../services/flashcard.service';
import { getSession } from '@/lib/auth/session';
import * as z from 'zod';

function errorResponse(error: unknown): NextResponse {
  if (error instanceof z.ZodError) {
    return NextResponse.json(
      { error: 'Validation failed', details: error.issues },
      { status: 400 }
    );
  }
  if (error instanceof Error) {
    const notFoundMessages = ['not found', 'Flashcard not found'];
    const isNotFound = notFoundMessages.some((msg) =>
      error.message.toLowerCase().includes(msg.toLowerCase())
    );
    if (isNotFound) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}

export const flashcardController = {
  async listFlashcards(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id } = await params;
      const flashcards = await flashcardService.getFlashcards(
        id,
        session.userId
      );

      return NextResponse.json({ flashcards });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async generateFlashcards(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id } = await params;
      const flashcards = await flashcardService.generateFlashcards(
        id,
        session.userId
      );

      return NextResponse.json({ flashcards }, { status: 201 });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async exportFlashcards(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id } = await params;
      const { searchParams } = new URL(request.url);
      const format = searchParams.get('format');

      if (format !== 'csv' && format !== 'json') {
        return NextResponse.json(
          { error: 'Invalid format. Use csv or json.' },
          { status: 400 }
        );
      }

      const exported = await flashcardService.exportFlashcards(
        id,
        session.userId,
        format
      );

      const contentType = format === 'csv' ? 'text/csv' : 'application/json';

      return new NextResponse(exported, {
        headers: {
          'Content-Type': contentType,
          'Content-Disposition': `attachment; filename="flashcards.${format}"`
        }
      });
    } catch (error) {
      return errorResponse(error);
    }
  }
};
