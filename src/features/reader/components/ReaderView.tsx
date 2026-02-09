'use client'

import { useEffect } from 'react'

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator
} from '@/components/ui/breadcrumb'
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup
} from '@/components/ui/resizable'
import { Skeleton } from '@/components/ui/skeleton'
import { useReaderStore } from '@/store/reader-store'

import { usePlaybackShortcuts } from '../hooks/usePlaybackShortcuts'
import { useProgressSync } from '../hooks/useProgressSync'

import { ContentPanel } from './ContentPanel'
import { FontSizeSelector } from './FontSizeSelector'
import { PlaybackBar } from './PlaybackBar'
import { SpeedControl } from './SpeedControl'
import { TableOfContents } from './TableOfContents'

interface ConversationData {
  id: string
  projectId: string
  title: string
  wordCount: number | null
  estimatedReadTime: number | null
  status: string
}

interface ContentBlockData {
  id: string
  blockType: 'heading' | 'paragraph' | 'list' | 'quote' | 'code'
  headingLevel: number | null
  content: string
  plainText: string
  wordCount: number | null
  sortOrder: number | null
}

interface ReaderViewProps {
  conversation: ConversationData
  blocks: ContentBlockData[]
  projectId: string
}

export function ReaderView({
  conversation,
  blocks,
  projectId
}: ReaderViewProps) {
  const setBlocks = useReaderStore((state) => state.setBlocks)
  const isProgressLoaded = useReaderStore((state) => state.isProgressLoaded)
  const reset = useReaderStore((state) => state.reset)
  const { loadProgress } = useProgressSync(conversation.id)

  usePlaybackShortcuts()

  // Initialize blocks
  useEffect(() => {
    setBlocks(blocks)
  }, [blocks, setBlocks])

  // Load saved progress after blocks are set
  useEffect(() => {
    if (blocks.length > 0) {
      loadProgress()
    }
  }, [blocks.length, loadProgress])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      reset()
    }
  }, [reset])

  const hasHeadings = blocks.some((b) => b.blockType === 'heading')

  return (
    <div className='flex h-[calc(100vh-4rem)] flex-col'>
      <div className='flex items-center justify-between border-b px-4 py-2'>
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href='/dashboard/projects'>
                Projects
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink
                href={`/dashboard/projects/${projectId}`}
              >
                Project
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{conversation.title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <div className='flex items-center gap-3'>
          {conversation.wordCount ? (
            <span className='text-muted-foreground text-xs'>
              {conversation.wordCount.toLocaleString()} words
              {conversation.estimatedReadTime
                ? ` / ${conversation.estimatedReadTime} min`
                : ''}
            </span>
          ) : null}
          <FontSizeSelector />
          <SpeedControl />
        </div>
      </div>

      {!isProgressLoaded ? (
        <div className='flex-1 p-6'>
          <div className='mx-auto max-w-3xl space-y-4'>
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className='h-6 w-full' />
            ))}
          </div>
        </div>
      ) : hasHeadings ? (
        <ResizablePanelGroup direction='horizontal' className='flex-1'>
          <ResizablePanel
            defaultSize={25}
            minSize={15}
            maxSize={40}
            className='border-r'
          >
            <TableOfContents />
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={75}>
            <ContentPanel />
          </ResizablePanel>
        </ResizablePanelGroup>
      ) : (
        <div className='flex-1'>
          <ContentPanel />
        </div>
      )}

      <PlaybackBar />
    </div>
  )
}
