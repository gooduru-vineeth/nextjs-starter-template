import { NextRequest, NextResponse } from 'next/server';
import { annotationService } from '../services/annotation.service';
import { getSession } from '@/lib/auth/session';
import * as z from 'zod';

const createHighlightSchema = z.object({
  startOffset: z.number().int().min(0),
  endOffset: z.number().int().min(0),
  selectedText: z.string().min(1),
  color: z.string().optional(),
  note: z.string().optional()
});

const createBookmarkSchema = z.object({
  position: z.number().int().min(0),
  label: z.string().min(1)
});

const exportFormatSchema = z.enum(['markdown', 'text', 'json']);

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

export const annotationController = {
  async createHighlight(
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
      const validated = createHighlightSchema.parse(body);

      const highlight = await annotationService.createHighlight({
        userId: session.userId,
        conversationId: id,
        startOffset: validated.startOffset,
        endOffset: validated.endOffset,
        selectedText: validated.selectedText,
        color: validated.color,
        note: validated.note
      });

      return NextResponse.json({ highlight }, { status: 201 });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async listHighlights(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id } = await params;
      const highlights = await annotationService.getAnnotations(
        id,
        session.userId
      );

      return NextResponse.json({ highlights: highlights.highlights });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async createBookmark(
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
      const validated = createBookmarkSchema.parse(body);

      const bookmark = await annotationService.createBookmark({
        userId: session.userId,
        conversationId: id,
        position: validated.position,
        label: validated.label
      });

      return NextResponse.json({ bookmark }, { status: 201 });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async listBookmarks(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id } = await params;
      const annotations = await annotationService.getAnnotations(
        id,
        session.userId
      );

      return NextResponse.json({ bookmarks: annotations.bookmarks });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async exportAnnotations(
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
      const formatParam = searchParams.get('format') ?? 'markdown';
      const format = exportFormatSchema.parse(formatParam);

      const exported = await annotationService.exportAnnotations(
        id,
        session.userId,
        format
      );

      const contentTypeMap = {
        markdown: 'text/markdown',
        text: 'text/plain',
        json: 'application/json'
      } as const;

      return new NextResponse(exported, {
        status: 200,
        headers: {
          'Content-Type': contentTypeMap[format]
        }
      });
    } catch (error) {
      return errorResponse(error);
    }
  }
};
