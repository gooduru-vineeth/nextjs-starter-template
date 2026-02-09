import { NextRequest, NextResponse } from 'next/server';
import { tagService } from '../services/tag.service';
import { getSession } from '@/lib/auth/session';
import * as z from 'zod';

const addTagSchema = z.object({
  name: z.string().min(1).optional(),
  type: z.string().min(1).optional(),
  auto: z.boolean().optional()
});

const removeTagSchema = z.object({
  tagId: z.string().uuid()
});

function errorResponse(error: unknown): NextResponse {
  if (error instanceof z.ZodError) {
    return NextResponse.json(
      { error: 'Validation failed', details: error.issues },
      { status: 400 }
    );
  }
  if (error instanceof Error) {
    const notFoundMessages = ['not found'];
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

export const tagController = {
  async getConversationTags(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id } = await params;
      const tags = await tagService.getConversationTags(id);

      return NextResponse.json({ tags });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async addOrAutoTag(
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
      const validated = addTagSchema.parse(body);

      if (validated.auto) {
        const tags = await tagService.autoTag(id, session.userId);
        return NextResponse.json({ tags }, { status: 201 });
      }

      if (!validated.name || !validated.type) {
        return NextResponse.json(
          { error: 'Name and type are required when not auto-tagging' },
          { status: 400 }
        );
      }

      const tag = await tagService.addTag(id, validated.name, validated.type);
      return NextResponse.json({ tag }, { status: 201 });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async removeTag(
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
      const validated = removeTagSchema.parse(body);

      await tagService.removeTag(id, validated.tagId);
      return NextResponse.json({ success: true });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async getAllTags(_request: NextRequest): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const tags = await tagService.getAllTags();
      return NextResponse.json({ tags });
    } catch (error) {
      return errorResponse(error);
    }
  }
};
