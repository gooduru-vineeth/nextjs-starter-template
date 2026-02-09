export interface ExtractedContent {
  title: string;
  content: string;
  language: string | null;
  metadata: Record<string, string>;
}

export type SourceType = 'paste' | 'upload' | 'url';

export type ConversationStatus = 'unread' | 'in_progress' | 'completed';

export interface CreateConversationInput {
  projectId: string;
  sourceType: SourceType;
  title?: string;
  text?: string;
  url?: string;
  file?: {
    buffer: Buffer;
    filename: string;
    mimeType: string;
  };
}
