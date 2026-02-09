import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { conversationService } from '@/features/conversations/services/conversation.service';

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');

    if (!query || query.trim().length === 0) {
      return NextResponse.json(
        { error: 'Search query is required' },
        { status: 400 }
      );
    }

    const results = await conversationService.searchConversations(
      session.userId,
      query
    );

    return NextResponse.json({ results });
  } catch {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
