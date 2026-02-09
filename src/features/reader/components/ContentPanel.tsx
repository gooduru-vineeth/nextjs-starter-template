'use client'

import { useEffect, useRef } from 'react'

import { ScrollArea } from '@/components/ui/scroll-area'
import { useReaderStore } from '@/store/reader-store'

import { useTTS } from '../hooks/useTTS'

import { ContentBlock } from './ContentBlock'

export function ContentPanel() {
  const blocks = useReaderStore((state) => state.blocks)
  const activeBlockIndex = useReaderStore((state) => state.activeBlockIndex)
  const fontSize = useReaderStore((state) => state.fontSize)
  const { playFromBlock } = useTTS()
  const containerRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to active block
  useEffect(() => {
    const activeElement = document.getElementById(
      `block-${blocks[activeBlockIndex]?.id}`
    )
    if (activeElement) {
      activeElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [activeBlockIndex, blocks])

  return (
    <ScrollArea className='h-full'>
      <div ref={containerRef} className='mx-auto max-w-3xl px-6 py-8 pb-24'>
        {blocks.map((block, index) => (
          <ContentBlock
            key={block.id}
            block={block}
            isActive={index === activeBlockIndex}
            index={index}
            onClickBlock={playFromBlock}
            fontSize={fontSize}
          />
        ))}
      </div>
    </ScrollArea>
  )
}
