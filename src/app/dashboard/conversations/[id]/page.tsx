import { getSession } from '@/lib/auth/session';
import { conversationService } from '@/features/conversations/services/conversation.service';
import { ReaderView } from '@/features/conversations/components/ReaderView';
import { redirect } from 'next/navigation';

interface ConversationPageProps {
  params: Promise<{ id: string }>;
}

export default async function ConversationPage({
  params
}: ConversationPageProps) {
  const session = await getSession();
  if (!session) {
    redirect('/auth/sign-in');
  }

  try {
    const { id } = await params;
    const conversation = await conversationService.getConversationById(
      id,
      session.userId
    );

    return <ReaderView conversation={conversation} />;
  } catch {
    redirect('/dashboard');
  }
}
