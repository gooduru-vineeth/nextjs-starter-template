export interface IngestionResult {
  title: string;
  extractedContent: string;
  structuredContent: StructuredContent;
  language: string;
  sourceType: 'text' | 'url' | 'upload';
  sourceUrl?: string;
  originalContent?: string;
}

export interface StructuredContent {
  sections: Section[];
  wordCount: number;
  estimatedReadTime: number;
}

export interface Section {
  type: 'heading' | 'paragraph' | 'list' | 'code' | 'blockquote';
  level?: number;
  content: string;
  startOffset: number;
  endOffset: number;
}
