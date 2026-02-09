'use client'

import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'
import { useReaderStore } from '@/store/reader-store'

import { useTTS } from '../hooks/useTTS'

export function TableOfContents() {
  const blocks = useReaderStore((state) => state.blocks)
  const activeBlockIndex = useReaderStore((state) => state.activeBlockIndex)
  const { playFromBlock } = useTTS()

  const headings = blocks
    .map((block, index) => ({ block, index }))
    .filter(({ block }) => block.blockType === 'heading')

  if (headings.length === 0) return null

  return (
    <ScrollArea className='h-full'>
      <div className='space-y-1 p-4'>
        <p className='text-muted-foreground mb-3 text-xs font-medium uppercase tracking-wider'>
          Table of Contents
        </p>
        {headings.map(({ block, index }) => {
          const level = block.headingLevel ?? 2
          const indent = Math.max(0, level - 1) * 12

          return (
            <button
              key={block.id}
              onClick={() => playFromBlock(index)}
              className={cn(
                'hover:bg-muted w-full rounded-md px-2 py-1.5 text-left text-sm transition-colors',
                activeBlockIndex === index &&
                  'bg-primary/10 text-primary font-medium'
              )}
              style={{ paddingLeft: `${indent + 8}px` }}
            >
              <span className='line-clamp-2'>{block.content}</span>
            </button>
          )
        })}
      </div>
    </ScrollArea>
  )
}
