'use client'

import { cn } from '@/lib/utils'

interface ContentBlockData {
  id: string
  blockType: 'heading' | 'paragraph' | 'list' | 'quote' | 'code'
  headingLevel: number | null
  content: string
  plainText: string
}

interface ContentBlockProps {
  block: ContentBlockData
  isActive: boolean
  index: number
  onClickBlock: (index: number) => void
  fontSize: number
}

export function ContentBlock({
  block,
  isActive,
  index,
  onClickBlock,
  fontSize
}: ContentBlockProps) {
  const baseClasses = cn(
    'cursor-pointer rounded-lg px-3 py-2 transition-all duration-200',
    isActive
      ? 'bg-primary/5 ring-primary/20 ring-2'
      : 'hover:bg-muted/50'
  )

  const style = {
    fontSize: block.blockType === 'heading' ? undefined : `${fontSize}px`
  }

  switch (block.blockType) {
    case 'heading': {
      const level = block.headingLevel ?? 2
      const sizes: Record<number, string> = {
        1: 'text-3xl font-bold',
        2: 'text-2xl font-bold',
        3: 'text-xl font-semibold',
        4: 'text-lg font-semibold',
        5: 'text-base font-medium',
        6: 'text-sm font-medium'
      }
      const Tag = `h${Math.min(level, 6)}` as
        | 'h1'
        | 'h2'
        | 'h3'
        | 'h4'
        | 'h5'
        | 'h6'
      return (
        <Tag
          className={cn(baseClasses, sizes[level] || sizes[2], 'mt-6 mb-3')}
          id={`block-${block.id}`}
          onClick={() => onClickBlock(index)}
        >
          {block.content}
        </Tag>
      )
    }
    case 'paragraph':
      return (
        <p
          className={cn(baseClasses, 'mb-4 leading-7')}
          id={`block-${block.id}`}
          onClick={() => onClickBlock(index)}
          style={style}
        >
          {block.content}
        </p>
      )
    case 'quote':
      return (
        <blockquote
          className={cn(
            baseClasses,
            'border-primary/30 mb-4 border-l-4 pl-4 italic'
          )}
          id={`block-${block.id}`}
          onClick={() => onClickBlock(index)}
          style={style}
        >
          {block.content}
        </blockquote>
      )
    case 'list':
      return (
        <li
          className={cn(baseClasses, 'ml-6 mb-1 list-disc')}
          id={`block-${block.id}`}
          onClick={() => onClickBlock(index)}
          style={style}
        >
          {block.content}
        </li>
      )
    case 'code':
      return (
        <pre
          className={cn(
            baseClasses,
            'bg-muted mb-4 overflow-x-auto rounded-lg p-4'
          )}
          id={`block-${block.id}`}
          onClick={() => onClickBlock(index)}
        >
          <code className='text-sm'>{block.content}</code>
        </pre>
      )
    default:
      return (
        <p
          className={cn(baseClasses, 'mb-4')}
          id={`block-${block.id}`}
          onClick={() => onClickBlock(index)}
          style={style}
        >
          {block.content}
        </p>
      )
  }
}
