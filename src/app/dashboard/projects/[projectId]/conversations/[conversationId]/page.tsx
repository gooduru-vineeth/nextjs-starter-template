import { redirect, notFound } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { conversationService } from '@/features/conversations/services/conversation.service';
import { ReadingLayout } from '@/features/conversations/components/ReadingLayout';

interface ConversationPageProps {
  params: Promise<{ projectId: string; conversationId: string }>;
}

export default async function ConversationPage({
  params
}: ConversationPageProps): Promise<React.ReactNode> {
  const session = await getSession();
  if (!session) {
    redirect('/auth/sign-in');
  }

  const { conversationId } = await params;

  let conversation;
  try {
    conversation = await conversationService.getConversation(
      conversationId,
      session.userId
    );
  } catch {
    notFound();
  }

  return <ReadingLayout conversation={conversation} />;
}
