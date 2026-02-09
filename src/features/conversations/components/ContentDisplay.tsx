'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useReaderStore } from '@/store/reader-store';

const FONT_FAMILIES: Record<string, string> = {
  system: 'ui-sans-serif, system-ui, sans-serif',
  serif: 'ui-serif, Georgia, Cambria, serif',
  'sans-serif': 'ui-sans-serif, system-ui, sans-serif',
  mono: 'ui-monospace, SFMono-Regular, monospace'
};

export function ContentDisplay() {
  const parsedContent = useReaderStore((s) => s.parsedContent);
  const currentSentenceIndex = useReaderStore((s) => s.currentSentenceIndex);
  const isPlaying = useReaderStore((s) => s.isPlaying);
  const textSettings = useReaderStore((s) => s.textSettings);
  const setCurrentSentence = useReaderStore((s) => s.setCurrentSentence);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeSentenceRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (isPlaying && activeSentenceRef.current) {
      activeSentenceRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
    }
  }, [currentSentenceIndex, isPlaying]);

  const handleSentenceClick = useCallback(
    (sentenceIndex: number) => {
      setCurrentSentence(sentenceIndex);
    },
    [setCurrentSentence]
  );

  if (!parsedContent) {
    return (
      <div className='flex items-center justify-center p-8'>
        <p className='text-muted-foreground'>No content to display</p>
      </div>
    );
  }

  const fontFamily =
    FONT_FAMILIES[textSettings.fontFamily] || FONT_FAMILIES.system;

  return (
    <div
      ref={containerRef}
      className='mx-auto max-w-3xl px-6 py-8'
      style={{
        fontSize: `${textSettings.fontSize}px`,
        fontFamily,
        lineHeight: textSettings.lineSpacing
      }}
    >
      {parsedContent.paragraphs.map((paragraph) => {
        const paragraphSentences = parsedContent.sentences.filter(
          (s) =>
            s.paragraphIndex === parsedContent.paragraphs.indexOf(paragraph)
        );

        const section = parsedContent.sections.find(
          (s) => s.id === `sec-${paragraph.sectionIndex}`
        );
        const isHeading =
          section && section.startOffset === paragraph.startOffset;

        if (isHeading && section) {
          const headingStyle = {
            fontSize: `${textSettings.fontSize * (1 + (7 - section.level) * 0.15)}px`
          };
          const headingClass = 'mt-8 mb-4 font-bold';
          const headingProps = {
            key: paragraph.id,
            id: paragraph.id,
            className: headingClass,
            style: headingStyle
          };

          switch (section.level) {
            case 1:
              return <h1 {...headingProps}>{paragraph.text}</h1>;
            case 2:
              return <h2 {...headingProps}>{paragraph.text}</h2>;
            case 3:
              return <h3 {...headingProps}>{paragraph.text}</h3>;
            case 4:
              return <h4 {...headingProps}>{paragraph.text}</h4>;
            case 5:
              return <h5 {...headingProps}>{paragraph.text}</h5>;
            default:
              return <h6 {...headingProps}>{paragraph.text}</h6>;
          }
        }

        return (
          <p key={paragraph.id} id={paragraph.id} className='mb-4'>
            {paragraphSentences.map((sentence) => {
              const globalIndex = parsedContent.sentences.indexOf(sentence);
              const isActive = globalIndex === currentSentenceIndex;

              return (
                <span
                  key={sentence.id}
                  ref={isActive ? activeSentenceRef : null}
                  data-sentence-index={globalIndex}
                  data-offset={sentence.startOffset}
                  onClick={() => handleSentenceClick(globalIndex)}
                  className={`cursor-pointer rounded-sm transition-colors ${
                    isActive && isPlaying
                      ? 'bg-primary/20 text-primary'
                      : isActive
                        ? 'bg-muted'
                        : 'hover:bg-muted/50'
                  }`}
                >
                  {sentence.text}{' '}
                </span>
              );
            })}
          </p>
        );
      })}
    </div>
  );
}
