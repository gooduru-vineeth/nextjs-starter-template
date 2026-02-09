'use client'

import { useEffect } from 'react'

import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useConversationStore } from '@/store/conversation-store'
import { IconFileText, IconLink, IconUpload } from '@tabler/icons-react'
import { formatDistanceToNow } from 'date-fns'
import Link from 'next/link'

const sourceIcons = {
  text: IconFileText,
  upload: IconUpload,
  url: IconLink
}

const statusColors = {
  processing: 'secondary',
  ready: 'default',
  error: 'destructive'
} as const

interface ConversationListProps {
  projectId: string
}

export function ConversationList({ projectId }: ConversationListProps) {
  const conversations = useConversationStore((state) => state.conversations)
  const isLoading = useConversationStore((state) => state.isLoading)
  const error = useConversationStore((state) => state.error)
  const fetchConversations = useConversationStore(
    (state) => state.fetchConversations
  )

  useEffect(() => {
    fetchConversations(projectId)
  }, [fetchConversations, projectId])

  if (isLoading) {
    return (
      <div className='space-y-3'>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className='h-[72px] rounded-lg' />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className='text-destructive rounded-lg border p-4'>
        Failed to load conversations: {error}
      </div>
    )
  }

  if (conversations.length === 0) {
    return (
      <div className='flex flex-col items-center justify-center rounded-xl border border-dashed py-12'>
        <p className='text-muted-foreground text-sm'>
          No content yet. Add your first piece of content to start reading
          and listening.
        </p>
      </div>
    )
  }

  return (
    <div className='space-y-2'>
      {conversations.map((convo) => {
        const SourceIcon = sourceIcons[convo.sourceType]
        return (
          <Link
            key={convo.id}
            href={`/dashboard/projects/${projectId}/conversations/${convo.id}`}
            className='hover:bg-muted/50 flex items-center gap-3 rounded-lg border p-3 transition-colors'
          >
            <SourceIcon className='text-muted-foreground h-5 w-5 shrink-0' />
            <div className='min-w-0 flex-1'>
              <p className='truncate text-sm font-medium'>{convo.title}</p>
              <div className='text-muted-foreground mt-1 flex items-center gap-2 text-xs'>
                <span>
                  {formatDistanceToNow(new Date(convo.createdAt), {
                    addSuffix: true
                  })}
                </span>
                {convo.wordCount ? (
                  <span>{convo.wordCount.toLocaleString()} words</span>
                ) : null}
                {convo.estimatedReadTime ? (
                  <span>{convo.estimatedReadTime} min read</span>
                ) : null}
              </div>
            </div>
            <Badge variant={statusColors[convo.status]}>
              {convo.status}
            </Badge>
          </Link>
        )
      })}
    </div>
  )
}
