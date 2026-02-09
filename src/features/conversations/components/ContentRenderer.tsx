'use client';

import { useEffect, useRef, useCallback } from 'react';
import { usePlaybackStore } from '@/store/playback-store';
import { useReadingSettingsStore } from '@/store/reading-settings-store';
import { cn } from '@/lib/utils';
import type { StructuredContent, Section } from '../services/ingestion/types';

interface ContentRendererProps {
  structuredContent: StructuredContent;
  contentRef?: React.RefObject<HTMLDivElement | null>;
}

const FONT_FAMILY_MAP: Record<string, string> = {
  default: 'ui-sans-serif, system-ui, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: '"Fira Code", "JetBrains Mono", monospace',
  dyslexia: '"OpenDyslexic", "Comic Sans MS", sans-serif'
};

function renderSection(section: Section, index: number): React.ReactNode {
  const { type, level, content } = section;

  switch (type) {
    case 'heading': {
      const headingLevel = level ?? 1;
      const Tag =
        `h${Math.min(headingLevel, 6)}` as keyof React.JSX.IntrinsicElements;
      const sizeClasses: Record<number, string> = {
        1: 'text-3xl font-bold mt-8 mb-4',
        2: 'text-2xl font-semibold mt-6 mb-3',
        3: 'text-xl font-semibold mt-5 mb-2',
        4: 'text-lg font-medium mt-4 mb-2',
        5: 'text-base font-medium mt-3 mb-1',
        6: 'text-sm font-medium mt-3 mb-1'
      };
      return (
        <Tag className={sizeClasses[headingLevel] ?? sizeClasses[1]}>
          {content}
        </Tag>
      );
    }
    case 'paragraph':
      return <p className='mb-4 leading-relaxed'>{content}</p>;
    case 'list': {
      const items = content
        .split('\n')
        .filter((item) => item.trim().length > 0);
      return (
        <ul className='mb-4 list-disc space-y-1 pl-6'>
          {items.map((item, i) => (
            <li key={`${index}-item-${i}`} className='leading-relaxed'>
              {item.replace(/^[-*]\s*/, '')}
            </li>
          ))}
        </ul>
      );
    }
    case 'code':
      return (
        <pre className='bg-muted mb-4 overflow-x-auto rounded-lg p-4'>
          <code className='text-sm'>{content}</code>
        </pre>
      );
    case 'blockquote':
      return (
        <blockquote className='border-primary/30 text-muted-foreground mb-4 border-l-4 pl-4 italic'>
          {content}
        </blockquote>
      );
    default:
      return <p className='mb-4'>{content}</p>;
  }
}

export function ContentRenderer({
  structuredContent,
  contentRef
}: ContentRendererProps): React.ReactNode {
  const internalRef = useRef<HTMLDivElement>(null);
  const containerRef = contentRef ?? internalRef;
  const currentParagraphIndex = usePlaybackStore(
    (s) => s.currentParagraphIndex
  );
  const seekTo = usePlaybackStore((s) => s.seekTo);
  const fontSize = useReadingSettingsStore((s) => s.fontSize);
  const lineSpacing = useReadingSettingsStore((s) => s.lineSpacing);
  const fontFamily = useReadingSettingsStore((s) => s.fontFamily);
  const theme = useReadingSettingsStore((s) => s.theme);

  const { sections } = structuredContent;

  useEffect(() => {
    if (!containerRef.current) return;
    const activeElement = containerRef.current.querySelector(
      `[data-paragraph-index="${currentParagraphIndex}"]`
    );
    if (activeElement) {
      activeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [currentParagraphIndex]);

  const handleSectionClick = useCallback(
    (section: Section, index: number) => {
      seekTo(section.startOffset, index);
    },
    [seekTo]
  );

  const themeClasses: Record<string, string> = {
    light: '',
    dark: 'dark',
    sepia: 'bg-amber-50/50 text-amber-950'
  };

  if (!sections || sections.length === 0) {
    return (
      <div className='flex h-full items-center justify-center'>
        <p className='text-muted-foreground'>No content to display</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn('mx-auto max-w-3xl px-6 py-8', themeClasses[theme])}
      style={{
        fontSize: `${fontSize}px`,
        lineHeight: `${lineSpacing}`,
        fontFamily: FONT_FAMILY_MAP[fontFamily] ?? FONT_FAMILY_MAP.default
      }}
    >
      {sections.map((section, index) => (
        <div
          key={`section-${index}`}
          id={`section-${index}`}
          data-offset={section.startOffset}
          data-paragraph-index={index}
          className={cn(
            'cursor-pointer rounded-lg px-3 py-1 transition-colors duration-300',
            currentParagraphIndex === index && 'bg-primary/10'
          )}
          onClick={() => handleSectionClick(section, index)}
          role='button'
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleSectionClick(section, index);
            }
          }}
        >
          {renderSection(section, index)}
        </div>
      ))}
    </div>
  );
}
