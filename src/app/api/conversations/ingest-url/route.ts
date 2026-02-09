import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { conversationService } from '@/features/conversations/services/conversation.service';
import { ingestUrl } from '@/features/conversations/services/ingestion';
import * as z from 'zod';

const ingestUrlSchema = z.object({
  url: z.string().url(),
  projectId: z.string().uuid()
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validated = ingestUrlSchema.parse(body);

    const ingestionResult = await ingestUrl(validated.url);

    const conversation = await conversationService.createConversation(
      session.userId,
      {
        projectId: validated.projectId,
        title: ingestionResult.title,
        sourceType: 'url',
        sourceUrl: ingestionResult.sourceUrl,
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
}
