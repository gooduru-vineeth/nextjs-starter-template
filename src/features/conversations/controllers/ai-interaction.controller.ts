import { NextRequest, NextResponse } from 'next/server';
import { aiInteractionService } from '../services/ai-interaction.service';
import { getSession } from '@/lib/auth/session';
import * as z from 'zod';

const INTERACTION_TYPES = [
  'question',
  'key_points',
  'glossary',
  'translation',
  'simplification'
] as const;

const createInteractionSchema = z.object({
  type: z.enum(INTERACTION_TYPES),
  prompt: z.string().min(1).optional(),
  options: z
    .object({
      count: z.number().int().min(1).max(20).optional(),
      targetLanguage: z.string().min(1).optional(),
      level: z.string().min(1).optional()
    })
    .optional()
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

export const aiInteractionController = {
  async createInteraction(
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
      const validated = createInteractionSchema.parse(body);

      let interaction;

      switch (validated.type) {
        case 'question': {
          if (!validated.prompt) {
            return NextResponse.json(
              { error: 'Prompt is required for questions' },
              { status: 400 }
            );
          }
          interaction = await aiInteractionService.askQuestion(
            id,
            session.userId,
            validated.prompt
          );
          break;
        }
        case 'key_points': {
          interaction = await aiInteractionService.extractKeyPoints(
            id,
            session.userId,
            validated.options?.count
          );
          break;
        }
        case 'glossary': {
          interaction = await aiInteractionService.generateGlossary(
            id,
            session.userId
          );
          break;
        }
        case 'translation': {
          const targetLanguage = validated.options?.targetLanguage;
          if (!targetLanguage) {
            return NextResponse.json(
              { error: 'Target language is required for translations' },
              { status: 400 }
            );
          }
          interaction = await aiInteractionService.translate(
            id,
            session.userId,
            targetLanguage
          );
          break;
        }
        case 'simplification': {
          const level = validated.options?.level ?? 'simple';
          interaction = await aiInteractionService.simplify(
            id,
            session.userId,
            level
          );
          break;
        }
      }

      return NextResponse.json({ interaction }, { status: 201 });
    } catch (error) {
      return errorResponse(error);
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

      const { id } = await params;
      const { searchParams } = new URL(request.url);
      const type = searchParams.get('type');

      let interactions;

      if (type) {
        interactions = await aiInteractionService.getInteractionsByType(
          id,
          session.userId,
          type
        );
      } else {
        interactions = await aiInteractionService.getInteractions(
          id,
          session.userId
        );
      }

      return NextResponse.json({ interactions });
    } catch (error) {
      return errorResponse(error);
    }
  }
};
