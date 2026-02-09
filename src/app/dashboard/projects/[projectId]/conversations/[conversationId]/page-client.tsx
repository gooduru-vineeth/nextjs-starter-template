'use client'

import { useEffect, useState } from 'react'

import { Skeleton } from '@/components/ui/skeleton'
import { ReaderView } from '@/features/reader/components/ReaderView'

interface ContentBlockData {
  id: string
  blockType: 'heading' | 'paragraph' | 'list' | 'quote' | 'code'
  headingLevel: number | null
  content: string
  plainText: string
  wordCount: number | null
  sortOrder: number | null
}

interface ConversationData {
  conversation: {
    id: string
    projectId: string
    title: string
    sourceType: string
    wordCount: number | null
    estimatedReadTime: number | null
    status: string
  }
  blocks: ContentBlockData[]
}

interface ConversationReaderClientProps {
  projectId: string
  conversationId: string
}

export function ConversationReaderClient({
  projectId,
  conversationId
}: ConversationReaderClientProps) {
  const [data, setData] = useState<ConversationData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchData = async (): Promise<void> => {
      try {
        const response = await fetch(`/api/conversations/${conversationId}`)
        if (response.ok) {
          const json = await response.json()
          setData(json)
        }
      } finally {
        setIsLoading(false)
      }
    }
    fetchData()
  }, [conversationId])

  if (isLoading) {
    return (
      <div className='flex flex-1 flex-col gap-4 p-4 pt-0'>
        <Skeleton className='h-6 w-64' />
        <Skeleton className='h-8 w-96' />
        <div className='space-y-3'>
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className='h-6 w-full' />
          ))}
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className='flex flex-1 flex-col items-center justify-center p-4'>
        <p className='text-muted-foreground'>Content not found</p>
      </div>
    )
  }

  return (
    <ReaderView
      conversation={data.conversation}
      blocks={data.blocks}
      projectId={projectId}
    />
  )
}
