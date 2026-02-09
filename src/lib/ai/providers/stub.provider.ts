import type { AIProvider, SummaryLevel } from '../types';

function splitSentences(content: string): string[] {
  return content
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

const SENTENCE_LIMITS: Record<SummaryLevel, number> = {
  brief: 3,
  medium: 10,
  detailed: 30,
  custom: 10
};

export const stubProvider: AIProvider = {
  async summarize(
    content: string,
    level: SummaryLevel,
    _customPrompt?: string
  ): Promise<string> {
    const sentences = splitSentences(content);
    const limit = SENTENCE_LIMITS[level];
    return sentences.slice(0, limit).join(' ');
  },

  async askQuestion(_content: string, question: string): Promise<string> {
    return `AI integration pending. Question received: ${question}`;
  },

  async extractKeyPoints(content: string, count?: number): Promise<string[]> {
    const sentences = splitSentences(content);
    const limit = count ?? 5;
    return sentences.slice(0, limit);
  },

  async translate(content: string, targetLanguage: string): Promise<string> {
    return `AI integration pending. Translation to ${targetLanguage} requested for content of length ${content.length}.`;
  },

  async simplify(content: string, level: string): Promise<string> {
    return `AI integration pending. Simplification to level "${level}" requested for content of length ${content.length}.`;
  }
};
