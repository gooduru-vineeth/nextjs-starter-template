import type { IngestionResult, Section, StructuredContent } from './types';

function parseTextIntoSections(text: string): Section[] {
  const sections: Section[] = [];
  const lines = text.split('\n');
  let currentOffset = 0;
  let currentParagraph = '';
  let paragraphStartOffset = 0;

  const flushParagraph = (): void => {
    if (currentParagraph.trim().length > 0) {
      sections.push({
        type: 'paragraph',
        content: currentParagraph.trim(),
        startOffset: paragraphStartOffset,
        endOffset: currentOffset - 1
      });
    }
    currentParagraph = '';
    paragraphStartOffset = currentOffset;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineStart = currentOffset;

    // Detect markdown headings
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      flushParagraph();
      const level = headingMatch[1].length;
      const content = headingMatch[2].trim();
      sections.push({
        type: 'heading',
        level,
        content,
        startOffset: lineStart,
        endOffset: lineStart + line.length
      });
      currentOffset = lineStart + line.length + 1;
      paragraphStartOffset = currentOffset;
      continue;
    }

    // Detect blockquotes
    const blockquoteMatch = line.match(/^>\s*(.*)$/);
    if (blockquoteMatch) {
      flushParagraph();
      sections.push({
        type: 'blockquote',
        content: blockquoteMatch[1].trim(),
        startOffset: lineStart,
        endOffset: lineStart + line.length
      });
      currentOffset = lineStart + line.length + 1;
      paragraphStartOffset = currentOffset;
      continue;
    }

    // Detect list items
    const listMatch = line.match(/^(\s*[-*+]|\s*\d+\.)\s+(.+)$/);
    if (listMatch) {
      flushParagraph();
      sections.push({
        type: 'list',
        content: listMatch[2].trim(),
        startOffset: lineStart,
        endOffset: lineStart + line.length
      });
      currentOffset = lineStart + line.length + 1;
      paragraphStartOffset = currentOffset;
      continue;
    }

    // Detect code blocks (fenced)
    if (line.startsWith('```')) {
      flushParagraph();
      const codeLines: string[] = [];
      const codeStartOffset = lineStart;
      currentOffset = lineStart + line.length + 1;

      for (let j = i + 1; j < lines.length; j++) {
        i = j;
        const codeLine = lines[j];
        currentOffset += codeLine.length + 1;
        if (codeLine.startsWith('```')) {
          break;
        }
        codeLines.push(codeLine);
      }

      sections.push({
        type: 'code',
        content: codeLines.join('\n'),
        startOffset: codeStartOffset,
        endOffset: currentOffset - 1
      });
      paragraphStartOffset = currentOffset;
      continue;
    }

    // Empty line -> paragraph break
    if (line.trim() === '') {
      flushParagraph();
      currentOffset = lineStart + line.length + 1;
      paragraphStartOffset = currentOffset;
      continue;
    }

    // Accumulate paragraph text
    if (currentParagraph === '') {
      paragraphStartOffset = lineStart;
    }
    currentParagraph += (currentParagraph ? ' ' : '') + line;
    currentOffset = lineStart + line.length + 1;
  }

  // Flush any remaining paragraph
  flushParagraph();

  return sections;
}

function extractTitle(text: string, sections: Section[]): string {
  const headingSection = sections.find((s) => s.type === 'heading');
  if (headingSection) {
    return headingSection.content;
  }
  const trimmed = text.trim();
  if (trimmed.length <= 60) {
    return trimmed;
  }
  return trimmed.substring(0, 60).trim() + '...';
}

function countWords(text: string): number {
  const words = text.trim().split(/\s+/);
  if (words.length === 1 && words[0] === '') {
    return 0;
  }
  return words.length;
}

export function ingestText(rawText: string): IngestionResult {
  const sections = parseTextIntoSections(rawText);
  const wordCount = countWords(rawText);
  const estimatedReadTime = Math.max(1, Math.ceil(wordCount / 200));
  const title = extractTitle(rawText, sections);

  const structuredContent: StructuredContent = {
    sections,
    wordCount,
    estimatedReadTime
  };

  return {
    title,
    extractedContent: rawText,
    structuredContent,
    language: 'en',
    sourceType: 'text',
    originalContent: rawText
  };
}
