import type { IngestionResult, Section, StructuredContent } from './types';

interface ArticleExtractorResult {
  title?: string;
  content?: string;
  text?: string;
  description?: string;
  author?: string;
  source?: string;
}

function validateUrl(url: string): void {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error('Invalid URL format');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('URL must use http:// or https:// protocol');
  }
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

function parseHtmlIntoSections(html: string): Section[] {
  const sections: Section[] = [];
  let currentOffset = 0;

  // Split by heading tags and paragraphs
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
      const level = parseInt(headingMatch[1], 10);
      const content = stripHtmlTags(headingMatch[2]).trim();
      if (content) {
        sections.push({
          type: 'heading',
          level,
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

    // Fallback: treat as paragraph if it has content after stripping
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

export async function ingestUrl(url: string): Promise<IngestionResult> {
  validateUrl(url);

  const { extract } = await import('@extractus/article-extractor');
  let article: ArticleExtractorResult | null;

  try {
    article = (await extract(url)) as ArticleExtractorResult | null;
  } catch {
    throw new Error(`Failed to fetch content from URL: ${url}`);
  }

  if (!article) {
    throw new Error('Could not extract article content from the provided URL');
  }

  const htmlContent = article.content || '';
  const plainText = article.text || stripHtmlTags(htmlContent);

  if (!plainText.trim()) {
    throw new Error('Extracted content is empty');
  }

  const sections = htmlContent
    ? parseHtmlIntoSections(htmlContent)
    : [
        {
          type: 'paragraph' as const,
          content: plainText,
          startOffset: 0,
          endOffset: plainText.length
        }
      ];

  const wordCount = countWords(plainText);
  const estimatedReadTime = Math.max(1, Math.ceil(wordCount / 200));
  const title = article.title || plainText.substring(0, 60).trim() + '...';

  const structuredContent: StructuredContent = {
    sections,
    wordCount,
    estimatedReadTime
  };

  return {
    title,
    extractedContent: plainText,
    structuredContent,
    language: 'en',
    sourceType: 'url',
    sourceUrl: url,
    originalContent: htmlContent || plainText
  };
}
