import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { conversationService } from '../services/conversation.service';
import { ingestText } from '../services/ingestion';
import * as z from 'zod';

const createConversationSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  content: z.string().min(1),
  sourceType: z.literal('text')
});

const updateConversationSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  isStarred: z.boolean().optional(),
  isArchived: z.boolean().optional()
});

const moveConversationSchema = z.object({
  projectId: z.string().uuid()
});

export const conversationController = {
  async listByProject(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id: projectId } = await params;
      const conversations = await conversationService.listConversations(
        projectId,
        session.userId
      );
      return NextResponse.json(conversations);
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

  async createInProject(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id: projectId } = await params;
      const body = await request.json();
      const validated = createConversationSchema.parse(body);

      const ingestionResult = ingestText(validated.content);
      const title = validated.title || ingestionResult.title;

      const conversation = await conversationService.createConversation(
        session.userId,
        {
          projectId,
          title,
          sourceType: 'text',
          originalContent: ingestionResult.originalContent,
          extractedContent: ingestionResult.extractedContent,
          structuredContent: ingestionResult.structuredContent,
          language: ingestionResult.language
        }
      );
      return NextResponse.json(conversation, { status: 201 });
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

  async getById(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id } = await params;
      const conversation = await conversationService.getConversation(
        id,
        session.userId
      );
      return NextResponse.json(conversation);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Conversation not found') {
          return NextResponse.json({ error: error.message }, { status: 404 });
        }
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

      const { id } = await params;
      const body = await request.json();
      const validated = updateConversationSchema.parse(body);
      const conversation = await conversationService.updateConversation(
        id,
        session.userId,
        validated
      );
      return NextResponse.json(conversation);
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

  async remove(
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
      if (error instanceof Error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  },

  async move(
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
      const validated = moveConversationSchema.parse(body);
      const conversation = await conversationService.moveConversation(
        id,
        session.userId,
        validated.projectId
      );
      return NextResponse.json(conversation);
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
