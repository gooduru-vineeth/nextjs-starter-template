'use client';

import { useCallback } from 'react';
import { usePlaybackStore } from '@/store/playback-store';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import type { StructuredContent } from '../services/ingestion/types';
import { IconClock, IconLetterCase } from '@tabler/icons-react';

interface TableOfContentsProps {
  structuredContent: StructuredContent;
}

export function TableOfContents({
  structuredContent
}: TableOfContentsProps): React.ReactNode {
  const currentParagraphIndex = usePlaybackStore(
    (s) => s.currentParagraphIndex
  );
  const seekTo = usePlaybackStore((s) => s.seekTo);

  const { sections, wordCount, estimatedReadTime } = structuredContent;

  const headings = sections
    .map((section, index) => ({
      section,
      index
    }))
    .filter(({ section }) => section.type === 'heading');

  const handleHeadingClick = useCallback(
    (index: number, startOffset: number) => {
      seekTo(startOffset, index);
      const element = document.getElementById(`section-${index}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    },
    [seekTo]
  );

  return (
    <div className='flex h-full flex-col'>
      <div className='border-b px-4 py-3'>
        <h3 className='text-sm font-semibold'>Table of Contents</h3>
        <div className='text-muted-foreground mt-2 flex flex-col gap-1 text-xs'>
          <div className='flex items-center gap-1.5'>
            <IconLetterCase className='size-3.5' />
            <span>{wordCount.toLocaleString()} words</span>
          </div>
          <div className='flex items-center gap-1.5'>
            <IconClock className='size-3.5' />
            <span>{estimatedReadTime} min read</span>
          </div>
        </div>
      </div>

      <ScrollArea className='flex-1'>
        <nav className='px-2 py-3'>
          {headings.length === 0 ? (
            <p className='text-muted-foreground px-2 text-xs'>
              No headings found
            </p>
          ) : (
            <ul className='space-y-0.5'>
              {headings.map(({ section, index }) => {
                const level = section.level ?? 1;
                const paddingLeft = (level - 1) * 12;

                const isActive = currentParagraphIndex === index;
                const isInRange = !isActive && currentParagraphIndex > index;

                const nextHeadingIndex = headings.find(
                  (h) => h.index > index
                )?.index;
                const isCurrent =
                  isInRange &&
                  (nextHeadingIndex === undefined ||
                    currentParagraphIndex < nextHeadingIndex);

                return (
                  <li key={`toc-${index}`}>
                    <button
                      className={cn(
                        'w-full rounded-md px-2 py-1.5 text-left text-sm transition-colors',
                        'hover:bg-accent hover:text-accent-foreground',
                        (isActive || isCurrent) &&
                          'bg-primary/10 text-primary font-medium',
                        !isActive && !isCurrent && 'text-muted-foreground'
                      )}
                      style={{ paddingLeft: `${paddingLeft + 8}px` }}
                      onClick={() =>
                        handleHeadingClick(index, section.startOffset)
                      }
                    >
                      <span className='line-clamp-2'>{section.content}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </nav>
      </ScrollArea>
    </div>
  );
}
