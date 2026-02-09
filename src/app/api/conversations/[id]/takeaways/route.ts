import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { conversationRepository } from '@/features/conversations/repositories/conversation.repository';
import { aiInteractionRepository } from '@/features/ai/repositories/ai-interaction.repository';
import { takeawaysService } from '@/features/ai/services/takeaways.service';

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: conversationId } = await params;

    const conversation = await conversationRepository.findById(conversationId);
    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      );
    }
    if (conversation.userId !== session.userId) {
      return NextResponse.json(
        { error: 'Not authorized to access this conversation' },
        { status: 403 }
      );
    }

    const result = await takeawaysService.extractTakeaways(
      conversation.extractedContent
    );

    const interaction = await aiInteractionRepository.create({
      conversationId,
      userId: session.userId,
      type: 'takeaways',
      input: null,
      output: result,
      metadata: null
    });

    return NextResponse.json(interaction, { status: 201 });
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
