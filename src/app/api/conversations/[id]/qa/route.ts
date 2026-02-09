import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { conversationRepository } from '@/features/conversations/repositories/conversation.repository';
import { aiInteractionRepository } from '@/features/ai/repositories/ai-interaction.repository';
import { qaService, type QAMessage } from '@/features/ai/services/qa.service';
import * as z from 'zod';

const qaSchema = z.object({
  question: z.string().min(1).max(2000)
});

export async function POST(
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
    const validated = qaSchema.parse(body);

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

    // Fetch last 10 Q&A interactions to build history
    const previousInteractions =
      await aiInteractionRepository.findByConversation(conversationId, 'qa');
    const recentInteractions = previousInteractions.slice(0, 10).reverse();

    const history: QAMessage[] = [];
    for (const interaction of recentInteractions) {
      if (interaction.input) {
        history.push({ role: 'user', content: interaction.input });
      }
      history.push({ role: 'assistant', content: interaction.output });
    }

    const answer = await qaService.askQuestion(
      conversation.extractedContent,
      validated.question,
      history
    );

    const interaction = await aiInteractionRepository.create({
      conversationId,
      userId: session.userId,
      type: 'qa',
      input: validated.question,
      output: answer,
      metadata: null
    });

    return NextResponse.json(interaction, { status: 201 });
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
