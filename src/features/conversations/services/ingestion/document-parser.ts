import type { IngestionResult, Section, StructuredContent } from './types';

interface MammothResult {
  value: string;
  messages: Array<{ type: string; message: string }>;
}

const SUPPORTED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/markdown',
  'text/x-markdown',
  'text/plain'
] as const;

type SupportedMimeType = (typeof SUPPORTED_MIME_TYPES)[number];

function isSupportedMimeType(mimeType: string): mimeType is SupportedMimeType {
  return (SUPPORTED_MIME_TYPES as readonly string[]).includes(mimeType);
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseTextIntoSections(text: string): Section[] {
  const sections: Section[] = [];
  const paragraphs = text.split(/\n\s*\n/);
  let currentOffset = 0;

  for (const paragraph of paragraphs) {
    const trimmed = paragraph.trim();
    if (!trimmed) {
      currentOffset += paragraph.length + 1;
      continue;
    }

    // Check for markdown headings
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      sections.push({
        type: 'heading',
        level: headingMatch[1].length,
        content: headingMatch[2].trim(),
        startOffset: currentOffset,
        endOffset: currentOffset + trimmed.length
      });
    } else {
      sections.push({
        type: 'paragraph',
        content: trimmed,
        startOffset: currentOffset,
        endOffset: currentOffset + trimmed.length
      });
    }

    currentOffset += paragraph.length + 2;
  }

  return sections;
}

function parseMarkdownIntoSections(text: string): Section[] {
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

    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      flushParagraph();
      sections.push({
        type: 'heading',
        level: headingMatch[1].length,
        content: headingMatch[2].trim(),
        startOffset: lineStart,
        endOffset: lineStart + line.length
      });
      currentOffset = lineStart + line.length + 1;
      paragraphStartOffset = currentOffset;
      continue;
    }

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

    if (line.trim() === '') {
      flushParagraph();
      currentOffset = lineStart + line.length + 1;
      paragraphStartOffset = currentOffset;
      continue;
    }

    if (currentParagraph === '') {
      paragraphStartOffset = lineStart;
    }
    currentParagraph += (currentParagraph ? ' ' : '') + line;
    currentOffset = lineStart + line.length + 1;
  }

  flushParagraph();
  return sections;
}

function parseHtmlIntoSections(html: string): Section[] {
  const sections: Section[] = [];
  let currentOffset = 0;

  const blocks = html.split(
    /(<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>|<p[^>]*>[\s\S]*?<\/p>|<blockquote[^>]*>[\s\S]*?<\/blockquote>|<ul[^>]*>[\s\S]*?<\/ul>|<ol[^>]*>[\s\S]*?<\/ol>|<pre[^>]*>[\s\S]*?<\/pre>)/gi
  );

  for (const block of blocks) {
    const trimmedBlock = block.trim();
    if (!trimmedBlock) continue;

    const headingMatch = trimmedBlock.match(
      /<h([1-6])[^>]*>([\s\S]*?)<\/h[1-6]>/i
    );
    if (headingMatch) {
      const content = stripHtmlTags(headingMatch[2]).trim();
      if (content) {
        sections.push({
          type: 'heading',
          level: parseInt(headingMatch[1], 10),
          content,
          startOffset: currentOffset,
          endOffset: currentOffset + content.length
        });
        currentOffset += content.length + 1;
      }
      continue;
    }

    const blockquoteMatch = trimmedBlock.match(
      /<blockquote[^>]*>([\s\S]*?)<\/blockquote>/i
    );
    if (blockquoteMatch) {
      const content = stripHtmlTags(blockquoteMatch[1]).trim();
      if (content) {
        sections.push({
          type: 'blockquote',
          content,
          startOffset: currentOffset,
          endOffset: currentOffset + content.length
        });
        currentOffset += content.length + 1;
      }
      continue;
    }

    const listMatch = trimmedBlock.match(
      /<(?:ul|ol)[^>]*>([\s\S]*?)<\/(?:ul|ol)>/i
    );
    if (listMatch) {
      const items = listMatch[1].match(/<li[^>]*>([\s\S]*?)<\/li>/gi);
      if (items) {
        for (const item of items) {
          const content = stripHtmlTags(item).trim();
          if (content) {
            sections.push({
              type: 'list',
              content,
              startOffset: currentOffset,
              endOffset: currentOffset + content.length
            });
            currentOffset += content.length + 1;
          }
        }
      }
      continue;
    }

    const preMatch = trimmedBlock.match(/<pre[^>]*>([\s\S]*?)<\/pre>/i);
    if (preMatch) {
      const content = stripHtmlTags(preMatch[1]).trim();
      if (content) {
        sections.push({
          type: 'code',
          content,
          startOffset: currentOffset,
          endOffset: currentOffset + content.length
        });
        currentOffset += content.length + 1;
      }
      continue;
    }

    const pMatch = trimmedBlock.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    if (pMatch) {
      const content = stripHtmlTags(pMatch[1]).trim();
      if (content) {
        sections.push({
          type: 'paragraph',
          content,
          startOffset: currentOffset,
          endOffset: currentOffset + content.length
        });
        currentOffset += content.length + 1;
      }
      continue;
    }

    const content = stripHtmlTags(trimmedBlock).trim();
    if (content) {
      sections.push({
        type: 'paragraph',
        content,
        startOffset: currentOffset,
        endOffset: currentOffset + content.length
      });
      currentOffset += content.length + 1;
    }
  }

  return sections;
}

function countWords(text: string): number {
  const words = text.trim().split(/\s+/);
  if (words.length === 1 && words[0] === '') {
    return 0;
  }
  return words.length;
}

function buildResult(
  text: string,
  sections: Section[],
  filename: string,
  title?: string
): IngestionResult {
  const wordCount = countWords(text);
  const estimatedReadTime = Math.max(1, Math.ceil(wordCount / 200));

  const resolvedTitle =
    title ||
    sections.find((s) => s.type === 'heading')?.content ||
    filename.replace(/\.[^.]+$/, '');

  const structuredContent: StructuredContent = {
    sections,
    wordCount,
    estimatedReadTime
  };

  return {
    title: resolvedTitle,
    extractedContent: text,
    structuredContent,
    language: 'en',
    sourceType: 'upload',
    originalContent: text
  };
}

export async function parsePdf(
  buffer: Buffer,
  filename: string
): Promise<IngestionResult> {
  const { PDFParse } = await import('pdf-parse');

  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  const textResult = await parser.getText();
  const text = textResult.text;

  if (!text.trim()) {
    await parser.destroy();
    throw new Error('PDF file contains no extractable text');
  }

  let title: string | undefined;
  try {
    const infoResult = await parser.getInfo();
    title = infoResult.info?.Title as string | undefined;
  } catch {
    // Info extraction can fail; ignore and use filename
  }

  await parser.destroy();

  const sections = parseTextIntoSections(text);
  return buildResult(text, sections, filename, title);
}

export async function parseDocx(
  buffer: Buffer,
  filename: string
): Promise<IngestionResult> {
  const mammoth = await import('mammoth');
  const result: MammothResult = await mammoth.convertToHtml({ buffer });

  const htmlContent = result.value;
  if (!htmlContent.trim()) {
    throw new Error('DOCX file contains no extractable content');
  }

  const plainText = stripHtmlTags(htmlContent);
  const sections = parseHtmlIntoSections(htmlContent);

  return buildResult(plainText, sections, filename);
}

export function parseMarkdown(text: string, filename: string): IngestionResult {
  if (!text.trim()) {
    throw new Error('Markdown file is empty');
  }

  const sections = parseMarkdownIntoSections(text);
  return buildResult(text, sections, filename);
}

export function parseTxt(text: string, filename: string): IngestionResult {
  if (!text.trim()) {
    throw new Error('Text file is empty');
  }

  const sections = parseTextIntoSections(text);
  const title = filename.replace(/\.[^.]+$/, '');
  return buildResult(text, sections, filename, title);
}

export async function parseDocument(
  buffer: Buffer,
  mimeType: string,
  filename: string
): Promise<IngestionResult> {
  if (!isSupportedMimeType(mimeType)) {
    throw new Error(
      `Unsupported file type: ${mimeType}. Supported types: PDF, DOCX, Markdown, and plain text.`
    );
  }

  switch (mimeType) {
    case 'application/pdf':
      return parsePdf(buffer, filename);
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      return parseDocx(buffer, filename);
    case 'text/markdown':
    case 'text/x-markdown':
      return parseMarkdown(buffer.toString('utf-8'), filename);
    case 'text/plain':
      return parseTxt(buffer.toString('utf-8'), filename);
  }
}
