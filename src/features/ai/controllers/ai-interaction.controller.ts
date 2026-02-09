import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { aiInteractionService } from '../services/ai-interaction.service';
import * as z from 'zod';

const summarizeSchema = z
  .object({
    level: z.enum(['tldr', 'short', 'medium', 'detailed', 'custom']),
    customInstruction: z.string().min(1).max(1000).optional()
  })
  .refine(
    (data) => {
      if (data.level === 'custom' && !data.customInstruction) {
        return false;
      }
      return true;
    },
    {
      message: 'customInstruction is required when level is "custom"',
      path: ['customInstruction']
    }
  );

export const aiInteractionController = {
  async summarize(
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
      const validated = summarizeSchema.parse(body);

      const interaction = await aiInteractionService.generateSummary(
        conversationId,
        session.userId,
        validated.level,
        validated.customInstruction
      );

      return NextResponse.json(interaction, { status: 201 });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: 'Validation failed', details: error.issues },
          { status: 400 }
        );
      }
      if (error instanceof Error) {
        if (error.message === 'Conversation not found') {
          return NextResponse.json({ error: error.message }, { status: 404 });
        }
        if (error.message === 'Not authorized to access this conversation') {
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

  async listInteractions(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id: conversationId } = await params;
      const { searchParams } = new URL(request.url);
      const type = searchParams.get('type') ?? undefined;

      const interactions = await aiInteractionService.getInteractions(
        conversationId,
        session.userId,
        type
      );

      return NextResponse.json(interactions);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Conversation not found') {
          return NextResponse.json({ error: error.message }, { status: 404 });
        }
        if (error.message === 'Not authorized to access this conversation') {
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
