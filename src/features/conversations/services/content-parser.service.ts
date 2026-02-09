export interface Section {
  id: string;
  heading: string;
  level: number;
  startOffset: number;
  endOffset: number;
}

export interface Sentence {
  id: string;
  text: string;
  startOffset: number;
  endOffset: number;
  paragraphIndex: number;
  sectionIndex: number;
}

export interface Paragraph {
  id: string;
  text: string;
  startOffset: number;
  endOffset: number;
  sectionIndex: number;
}

export interface ParsedContent {
  sections: Section[];
  sentences: Sentence[];
  paragraphs: Paragraph[];
}

const HEADING_REGEX = /^(#{1,6})\s+(.+)$/;
const SENTENCE_BOUNDARY = /(?<=[.!?])\s+(?=[A-Z\u00C0-\u024F])|(?<=[.!?])$/g;
const ABBREVIATIONS = new Set([
  'Mr',
  'Mrs',
  'Ms',
  'Dr',
  'Prof',
  'Sr',
  'Jr',
  'vs',
  'etc',
  'Inc',
  'Ltd',
  'Corp',
  'Co',
  'St',
  'Ave',
  'Blvd',
  'Dept',
  'Est',
  'Fig',
  'Vol',
  'No',
  'Sgt',
  'Capt',
  'Gen',
  'Gov',
  'Pres',
  'Rev',
  'Sen',
  'Rep'
]);

function isAbbreviation(text: string): boolean {
  const lastWord = text.split(/\s+/).pop()?.replace(/\.$/, '') ?? '';
  return ABBREVIATIONS.has(lastWord);
}

function splitSentences(text: string): string[] {
  const sentences: string[] = [];
  let current = '';

  const words = text.split(/(\s+)/);
  for (const word of words) {
    current += word;
    if (/[.!?]\s*$/.test(current) && !isAbbreviation(current.trim())) {
      const trimmed = current.trim();
      if (trimmed) {
        sentences.push(trimmed);
        current = '';
      }
    }
  }

  const remaining = current.trim();
  if (remaining) {
    sentences.push(remaining);
  }

  return sentences;
}

export const contentParserService = {
  parse(content: string): ParsedContent {
    const sections: Section[] = [];
    const paragraphs: Paragraph[] = [];
    const sentences: Sentence[] = [];

    const lines = content.split('\n');
    let currentOffset = 0;
    let currentSectionIndex = 0;
    let paragraphBuffer = '';
    let paragraphStart = 0;

    const flushParagraph = () => {
      const text = paragraphBuffer.trim();
      if (!text) return;

      const para: Paragraph = {
        id: `p-${paragraphs.length}`,
        text,
        startOffset: paragraphStart,
        endOffset: paragraphStart + text.length,
        sectionIndex: currentSectionIndex
      };
      paragraphs.push(para);

      const paraSentences = splitSentences(text);
      let sentenceOffset = paragraphStart;
      for (const sentText of paraSentences) {
        const idx = text.indexOf(sentText, sentenceOffset - paragraphStart);
        const absStart = idx >= 0 ? paragraphStart + idx : sentenceOffset;

        sentences.push({
          id: `s-${sentences.length}`,
          text: sentText,
          startOffset: absStart,
          endOffset: absStart + sentText.length,
          paragraphIndex: paragraphs.length - 1,
          sectionIndex: currentSectionIndex
        });
        sentenceOffset = absStart + sentText.length;
      }

      paragraphBuffer = '';
    };

    for (const line of lines) {
      const headingMatch = line.match(HEADING_REGEX);

      if (headingMatch) {
        flushParagraph();
        const level = headingMatch[1].length;
        const heading = headingMatch[2].trim();

        sections.push({
          id: `sec-${sections.length}`,
          heading,
          level,
          startOffset: currentOffset,
          endOffset: currentOffset + line.length
        });
        currentSectionIndex = sections.length - 1;

        paragraphs.push({
          id: `p-${paragraphs.length}`,
          text: heading,
          startOffset: currentOffset,
          endOffset: currentOffset + line.length,
          sectionIndex: currentSectionIndex
        });
      } else if (line.trim() === '') {
        flushParagraph();
      } else {
        if (!paragraphBuffer) {
          paragraphStart = currentOffset;
        }
        paragraphBuffer += (paragraphBuffer ? ' ' : '') + line.trim();
      }

      currentOffset += line.length + 1;
    }

    flushParagraph();

    if (sections.length === 0) {
      sections.push({
        id: 'sec-0',
        heading: 'Content',
        level: 1,
        startOffset: 0,
        endOffset: content.length
      });
    }

    return { sections, sentences, paragraphs };
  }
};
