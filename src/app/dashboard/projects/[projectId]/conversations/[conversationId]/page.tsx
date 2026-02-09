import { getSession } from '@/lib/auth/session'
import { redirect } from 'next/navigation'

import { ConversationReaderClient } from './page-client'

interface ConversationPageProps {
  params: Promise<{ projectId: string; conversationId: string }>
}

export default async function ConversationPage({
  params
}: ConversationPageProps) {
  const session = await getSession()
  if (!session) return redirect('/auth/sign-in')

  const { projectId, conversationId } = await params
  return (
    <ConversationReaderClient
      projectId={projectId}
      conversationId={conversationId}
    />
  )
}
