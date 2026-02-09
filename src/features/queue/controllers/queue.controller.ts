import { NextRequest, NextResponse } from 'next/server';
import { queueService } from '../services/queue.service';
import { getSession } from '@/lib/auth/session';
import * as z from 'zod';

const addToQueueSchema = z.object({
  conversationId: z.string().uuid()
});

const reorderSchema = z.object({
  position: z.number().int().min(1)
});

function errorResponse(error: unknown): NextResponse {
  if (error instanceof z.ZodError) {
    return NextResponse.json(
      { error: 'Validation failed', details: error.issues },
      { status: 400 }
    );
  }
  if (error instanceof Error) {
    const notFoundMessages = ['not found', 'Queue item not found'];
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

export const queueController = {
  async listQueue(_request: NextRequest): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const items = await queueService.getQueue(session.userId);
      return NextResponse.json({ items });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async addToQueue(request: NextRequest): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const body = await request.json();
      const validated = addToQueueSchema.parse(body);
      const item = await queueService.addToQueue(
        session.userId,
        validated.conversationId
      );

      return NextResponse.json({ item }, { status: 201 });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async removeFromQueue(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id } = await params;
      await queueService.removeFromQueue(id, session.userId);

      return NextResponse.json({ success: true });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async reorderQueue(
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
      const validated = reorderSchema.parse(body);

      await queueService.reorderQueue(session.userId, id, validated.position);

      return NextResponse.json({ success: true });
    } catch (error) {
      return errorResponse(error);
    }
  }
};
