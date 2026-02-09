export type SummaryLevel = 'tldr' | 'short' | 'medium' | 'detailed' | 'custom';

export interface CompletionOptions {
  maxTokens?: number;
  temperature?: number;
  systemPrompt?: string;
}

export interface SummarizeRequest {
  level: SummaryLevel;
  customInstruction?: string;
}

export interface AiInteractionResponse {
  id: string;
  conversationId: string;
  userId: string;
  type: string;
  input: string | null;
  output: string;
  metadata: Record<string, string> | null;
  createdAt: Date;
}
