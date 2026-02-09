import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { annotationService } from '../services/annotation.service';
import * as z from 'zod';

const createAnnotationSchema = z.object({
  startOffset: z.number().int().min(0),
  endOffset: z.number().int().min(0),
  selectedText: z.string().min(1).max(10000),
  note: z.string().max(5000).optional(),
  color: z.string().max(20).optional()
});

const updateAnnotationSchema = z.object({
  note: z.string().max(5000).optional(),
  color: z.string().max(20).optional()
});

export const annotationController = {
  async list(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id: conversationId } = await params;
      const annotations = await annotationService.listAnnotations(
        conversationId,
        session.userId
      );

      return NextResponse.json(annotations);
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

  async create(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id: conversationId } = await params;
      const body = await request.json();
      const validated = createAnnotationSchema.parse(body);

      const annotation = await annotationService.createAnnotation(
        conversationId,
        session.userId,
        validated
      );

      return NextResponse.json(annotation, { status: 201 });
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

  async update(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id: annotationId } = await params;
      const body = await request.json();
      const validated = updateAnnotationSchema.parse(body);

      const annotation = await annotationService.updateAnnotation(
        annotationId,
        session.userId,
        validated
      );

      return NextResponse.json(annotation);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: 'Validation failed', details: error.issues },
          { status: 400 }
        );
      }
      if (error instanceof Error) {
        if (error.message === 'Annotation not found') {
          return NextResponse.json({ error: error.message }, { status: 404 });
        }
        if (error.message === 'Not authorized to access this annotation') {
          return NextResponse.json({ error: error.message }, { status: 403 });
        }
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  },

  async remove(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id: annotationId } = await params;
      await annotationService.deleteAnnotation(annotationId, session.userId);

      return NextResponse.json({ success: true });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Annotation not found') {
          return NextResponse.json({ error: error.message }, { status: 404 });
        }
        if (error.message === 'Not authorized to access this annotation') {
          return NextResponse.json({ error: error.message }, { status: 403 });
        }
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  },

  async explain(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id: annotationId } = await params;
      const annotation = await annotationService.explainAnnotation(
        annotationId,
        session.userId
      );

      return NextResponse.json(annotation);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Annotation not found') {
          return NextResponse.json({ error: error.message }, { status: 404 });
        }
        if (error.message === 'Not authorized to access this annotation') {
          return NextResponse.json({ error: error.message }, { status: 403 });
        }
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  }
};
