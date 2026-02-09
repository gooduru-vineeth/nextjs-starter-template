import type { ExtractedContent } from '../types';

function detectLanguage(text: string): string | null {
  const sample = text.slice(0, 500);
  const hasLatinChars = /[a-zA-Z]/.test(sample);
  const hasCJK = /[\u4e00-\u9fff\u3040-\u309f\u30a0-\u30ff]/.test(sample);
  const hasCyrillic = /[\u0400-\u04ff]/.test(sample);
  const hasArabic = /[\u0600-\u06ff]/.test(sample);

  if (hasCJK) return 'zh';
  if (hasCyrillic) return 'ru';
  if (hasArabic) return 'ar';
  if (hasLatinChars) return 'en';
  return null;
}

function generateTitle(content: string, source?: string): string {
  if (source) return source;

  const firstLine = content.split('\n').find((line) => line.trim().length > 0);
  if (!firstLine) return 'Untitled';

  const trimmed = firstLine.trim();
  if (trimmed.length <= 80) return trimmed;
  return trimmed.slice(0, 77) + '...';
}

export const contentExtractionService = {
  async extractFromText(rawText: string): Promise<ExtractedContent> {
    const content = rawText.trim();
    if (!content) {
      throw new Error('Content cannot be empty');
    }

    return {
      title: generateTitle(content),
      content,
      language: detectLanguage(content),
      metadata: { sourceType: 'paste' }
    };
  },

  async extractFromUrl(url: string): Promise<ExtractedContent> {
    const response = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; VoiceReader/1.0; +https://voicereader.app)'
      }
    });

    if (!response.ok) {
      throw new Error(
        `Failed to fetch URL: ${response.status} ${response.statusText}`
      );
    }

    const html = await response.text();
    const textContent = extractTextFromHtml(html);

    if (!textContent.trim()) {
      throw new Error('No readable content found at URL');
    }

    const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/i);
    const title = titleMatch
      ? titleMatch[1].trim()
      : generateTitle(textContent, url);

    return {
      title,
      content: textContent,
      language: detectLanguage(textContent),
      metadata: { sourceType: 'url', sourceUrl: url }
    };
  },

  async extractFromFile(
    buffer: Buffer,
    filename: string,
    mimeType: string
  ): Promise<ExtractedContent> {
    let content: string;

    if (
      mimeType === 'text/plain' ||
      mimeType === 'text/markdown' ||
      filename.endsWith('.txt') ||
      filename.endsWith('.md')
    ) {
      content = buffer.toString('utf-8');
    } else if (mimeType === 'application/pdf' || filename.endsWith('.pdf')) {
      content = await extractTextFromPdf(buffer);
    } else {
      content = buffer.toString('utf-8');
    }

    if (!content.trim()) {
      throw new Error('No readable content found in file');
    }

    return {
      title: generateTitle(content, filename.replace(/\.[^/.]+$/, '')),
      content: content.trim(),
      language: detectLanguage(content),
      metadata: { sourceType: 'upload', sourceFilename: filename, mimeType }
    };
  }
};

function extractTextFromHtml(html: string): string {
  let text = html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, '')
    .replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, '')
    .replace(/<header[^>]*>[\s\S]*?<\/header>/gi, '');

  text = text
    .replace(/<h[1-6][^>]*>(.*?)<\/h[1-6]>/gi, '\n\n$1\n\n')
    .replace(/<p[^>]*>(.*?)<\/p>/gi, '\n\n$1\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>(.*?)<\/li>/gi, '\n- $1')
    .replace(/<[^>]+>/g, '');

  text = text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

  text = text.replace(/\n{3,}/g, '\n\n').trim();

  return text;
}

async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParseModule = require('pdf-parse') as {
      PDFParse: new (data: Buffer) => {
        load: () => Promise<void>;
        getText: () => Promise<string>;
      };
    };
    const parser = new pdfParseModule.PDFParse(buffer);
    await parser.load();
    const text = await parser.getText();
    return text;
  } catch {
    throw new Error(
      'PDF parsing failed. The file may be corrupted or password-protected.'
    );
  }
}
