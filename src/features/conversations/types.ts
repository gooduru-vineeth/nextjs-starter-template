import type { StructuredContent } from './services/ingestion/types';

export type SourceType = 'text' | 'url' | 'upload';

export interface CreateConversationInput {
  projectId: string;
  title: string;
  sourceType: SourceType;
  sourceUrl?: string;
  originalContent?: string;
  extractedContent: string;
  structuredContent?: StructuredContent | Record<string, unknown>;
  language?: string;
}

export interface UpdateConversationInput {
  title?: string;
  isStarred?: boolean;
  isArchived?: boolean;
}
