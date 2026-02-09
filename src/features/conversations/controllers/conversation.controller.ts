import { NextRequest, NextResponse } from 'next/server';
import { conversationService } from '../services/conversation.service';
import { getSession } from '@/lib/auth/session';
import * as z from 'zod';

const createTextSchema = z.object({
  sourceType: z.literal('paste'),
  projectId: z.string().uuid(),
  text: z.string().min(1, 'Content cannot be empty'),
  title: z.string().optional()
});

const createUrlSchema = z.object({
  sourceType: z.literal('url'),
  projectId: z.string().uuid(),
  url: z.string().url('Invalid URL')
});

const createSchema = z.discriminatedUnion('sourceType', [
  createTextSchema,
  createUrlSchema
]);

const updateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  voiceId: z.string().optional(),
  playbackSpeed: z.number().min(0.5).max(4.0).optional(),
  status: z.enum(['unread', 'in_progress', 'completed']).optional(),
  readingProgress: z.number().min(0).max(100).optional(),
  projectId: z.string().uuid().optional(),
  isArchived: z.boolean().optional()
});

function errorResponse(error: unknown): NextResponse {
  if (error instanceof z.ZodError) {
    return NextResponse.json(
      { error: 'Validation failed', details: error.issues },
      { status: 400 }
    );
  }
  if (error instanceof Error) {
    const notFoundMessages = [
      'not found',
      'Conversation not found',
      'Project not found',
      'Target project not found'
    ];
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

export const conversationController = {
  async createConversation(request: NextRequest): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const body = await request.json();
      const validated = createSchema.parse(body);

      let conversation;

      if (validated.sourceType === 'paste') {
        conversation = await conversationService.createFromText({
          userId: session.userId,
          projectId: validated.projectId,
          text: validated.text,
          title: validated.title
        });
      } else {
        conversation = await conversationService.createFromUrl({
          userId: session.userId,
          projectId: validated.projectId,
          url: validated.url
        });
      }

      return NextResponse.json({ conversation }, { status: 201 });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async listConversations(request: NextRequest): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { searchParams } = new URL(request.url);
      const projectId = searchParams.get('projectId');
      const status = searchParams.get('status');

      const filters = {
        ...(status ? { status } : {})
      };

      let conversations;
      if (projectId) {
        conversations = await conversationService.getConversationsByProject(
          projectId,
          session.userId,
          filters
        );
      } else {
        conversations = await conversationService.getConversationsByUser(
          session.userId,
          filters
        );
      }

      return NextResponse.json({ conversations });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async getConversation(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id } = await params;
      const conversation = await conversationService.getConversationById(
        id,
        session.userId
      );

      return NextResponse.json({ conversation });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async updateConversation(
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
      const validated = updateSchema.parse(body);

      if (validated.isArchived === true) {
        const conversation = await conversationService.archiveConversation(
          id,
          session.userId
        );
        return NextResponse.json({ conversation });
      }

      if (validated.projectId) {
        const conversation = await conversationService.moveConversation(
          id,
          session.userId,
          validated.projectId
        );
        return NextResponse.json({ conversation });
      }

      const { projectId: _, isArchived: __, ...updateData } = validated;
      const conversation = await conversationService.updateConversation(
        id,
        session.userId,
        updateData
      );

      return NextResponse.json({ conversation });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async deleteConversation(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id } = await params;
      await conversationService.deleteConversation(id, session.userId);

      return NextResponse.json({ success: true });
    } catch (error) {
      return errorResponse(error);
    }
  }
};
