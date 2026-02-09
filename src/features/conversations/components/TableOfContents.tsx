'use client';

import { useReaderStore } from '@/store/reader-store';
import { ScrollArea } from '@/components/ui/scroll-area';

export function TableOfContents() {
  const parsedContent = useReaderStore((s) => s.parsedContent);
  const currentSentenceIndex = useReaderStore((s) => s.currentSentenceIndex);
  const setCurrentSentence = useReaderStore((s) => s.setCurrentSentence);

  if (!parsedContent || parsedContent.sections.length <= 1) {
    return null;
  }

  const currentSentence = parsedContent.sentences[currentSentenceIndex];
  const activeSectionIndex = currentSentence?.sectionIndex ?? 0;

  const handleSectionClick = (sectionIndex: number) => {
    const firstSentence = parsedContent.sentences.find(
      (s) => s.sectionIndex === sectionIndex
    );
    if (firstSentence) {
      const globalIndex = parsedContent.sentences.indexOf(firstSentence);
      setCurrentSentence(globalIndex);

      const targetParagraph = parsedContent.paragraphs.find(
        (p) => p.sectionIndex === sectionIndex
      );
      if (targetParagraph) {
        const element = document.getElementById(targetParagraph.id);
        element?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  return (
    <ScrollArea className='h-full'>
      <div className='p-4'>
        <h3 className='text-muted-foreground mb-3 text-sm font-semibold tracking-wider uppercase'>
          Contents
        </h3>
        <nav className='space-y-1'>
          {parsedContent.sections.map((section, index) => (
            <button
              key={section.id}
              onClick={() => handleSectionClick(index)}
              className={`block w-full truncate rounded-md px-3 py-1.5 text-left text-sm transition-colors ${
                index === activeSectionIndex
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
              style={{ paddingLeft: `${(section.level - 1) * 12 + 12}px` }}
              title={section.heading}
            >
              {section.heading}
            </button>
          ))}
        </nav>
      </div>
    </ScrollArea>
  );
}
