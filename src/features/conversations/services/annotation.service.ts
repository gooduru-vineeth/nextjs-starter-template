import { highlightRepository } from '../repositories/highlight.repository';
import { bookmarkRepository } from '../repositories/bookmark.repository';
import type { Highlight, Bookmark } from '@/lib/db/schema';

interface CreateHighlightInput {
  userId: string;
  conversationId: string;
  startOffset: number;
  endOffset: number;
  selectedText: string;
  color?: string;
  note?: string;
}

interface CreateBookmarkInput {
  userId: string;
  conversationId: string;
  position: number;
  label: string;
}

interface Annotations {
  highlights: Highlight[];
  bookmarks: Bookmark[];
}

type ExportFormat = 'markdown' | 'text' | 'json';

function formatHighlightsMarkdown(highlights: Highlight[]): string {
  if (highlights.length === 0) return '';

  const lines: string[] = ['## Highlights', ''];
  for (const h of highlights) {
    lines.push(
      `- **"${h.selectedText}"** (offset ${h.startOffset}–${h.endOffset}, color: ${h.color})`
    );
    if (h.note) {
      lines.push(`  - Note: ${h.note}`);
    }
  }
  return lines.join('\n');
}

function formatBookmarksMarkdown(bookmarks: Bookmark[]): string {
  if (bookmarks.length === 0) return '';

  const lines: string[] = ['## Bookmarks', ''];
  for (const b of bookmarks) {
    lines.push(`- **${b.label}** (position ${b.position})`);
  }
  return lines.join('\n');
}

function formatHighlightsText(highlights: Highlight[]): string {
  if (highlights.length === 0) return '';

  const lines: string[] = ['HIGHLIGHTS', ''];
  for (const h of highlights) {
    lines.push(
      `"${h.selectedText}" [offset ${h.startOffset}-${h.endOffset}, color: ${h.color}]`
    );
    if (h.note) {
      lines.push(`  Note: ${h.note}`);
    }
  }
  return lines.join('\n');
}

function formatBookmarksText(bookmarks: Bookmark[]): string {
  if (bookmarks.length === 0) return '';

  const lines: string[] = ['BOOKMARKS', ''];
  for (const b of bookmarks) {
    lines.push(`${b.label} [position ${b.position}]`);
  }
  return lines.join('\n');
}

export const annotationService = {
  async createHighlight(input: CreateHighlightInput): Promise<Highlight> {
    if (input.startOffset < 0 || input.endOffset < 0) {
      throw new Error('Offsets must be non-negative');
    }
    if (input.startOffset >= input.endOffset) {
      throw new Error('startOffset must be less than endOffset');
    }

    return highlightRepository.create({
      userId: input.userId,
      conversationId: input.conversationId,
      startOffset: input.startOffset,
      endOffset: input.endOffset,
      selectedText: input.selectedText,
      ...(input.color ? { color: input.color } : {}),
      ...(input.note ? { note: input.note } : {})
    });
  },

  async createBookmark(input: CreateBookmarkInput): Promise<Bookmark> {
    if (input.position < 0) {
      throw new Error('Position must be non-negative');
    }

    return bookmarkRepository.create({
      userId: input.userId,
      conversationId: input.conversationId,
      position: input.position,
      label: input.label
    });
  },

  async getAnnotations(
    conversationId: string,
    userId: string
  ): Promise<Annotations> {
    const [highlights, bookmarks] = await Promise.all([
      highlightRepository.findByConversationId(conversationId, userId),
      bookmarkRepository.findByConversationId(conversationId, userId)
    ]);

    return { highlights, bookmarks };
  },

  async updateHighlight(
    id: string,
    userId: string,
    data: Partial<Pick<Highlight, 'color' | 'note'>>
  ): Promise<Highlight> {
    const updated = await highlightRepository.update(id, userId, data);
    if (!updated) {
      throw new Error('Highlight not found');
    }
    return updated;
  },

  async deleteHighlight(id: string, userId: string): Promise<void> {
    const deleted = await highlightRepository.delete(id, userId);
    if (!deleted) {
      throw new Error('Highlight not found');
    }
  },

  async deleteBookmark(id: string, userId: string): Promise<void> {
    const deleted = await bookmarkRepository.delete(id, userId);
    if (!deleted) {
      throw new Error('Bookmark not found');
    }
  },

  async exportAnnotations(
    conversationId: string,
    userId: string,
    format: ExportFormat
  ): Promise<string> {
    const { highlights, bookmarks } = await this.getAnnotations(
      conversationId,
      userId
    );

    if (format === 'json') {
      return JSON.stringify({ highlights, bookmarks }, null, 2);
    }

    if (format === 'markdown') {
      const parts: string[] = ['# Annotations', ''];
      const highlightSection = formatHighlightsMarkdown(highlights);
      const bookmarkSection = formatBookmarksMarkdown(bookmarks);

      if (highlightSection) parts.push(highlightSection);
      if (highlightSection && bookmarkSection) parts.push('');
      if (bookmarkSection) parts.push(bookmarkSection);

      return parts.join('\n');
    }

    // text format
    const parts: string[] = ['ANNOTATIONS', ''];
    const highlightSection = formatHighlightsText(highlights);
    const bookmarkSection = formatBookmarksText(bookmarks);

    if (highlightSection) parts.push(highlightSection);
    if (highlightSection && bookmarkSection) parts.push('');
    if (bookmarkSection) parts.push(bookmarkSection);

    return parts.join('\n');
  }
};
