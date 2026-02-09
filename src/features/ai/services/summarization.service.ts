import { complete } from './ai-client';
import type { SummaryLevel } from '../types';

const MAX_CONTENT_LENGTH = 100000;

const SYSTEM_PROMPT =
  "You are a precise summarization assistant. Summarize only what is in the content. Do not add information that isn't present. Be accurate and concise.";

const TOKEN_LIMITS: Record<SummaryLevel, number> = {
  tldr: 300,
  short: 500,
  medium: 1500,
  detailed: 3000,
  custom: 2000
};

function buildPrompt(
  content: string,
  level: SummaryLevel,
  customInstruction?: string
): string {
  const truncated =
    content.length > MAX_CONTENT_LENGTH
      ? content.slice(0, MAX_CONTENT_LENGTH) +
        '\n\n(content truncated for processing)'
      : content;

  switch (level) {
    case 'tldr':
      return `Provide a TL;DR summary in exactly 2-3 sentences. Capture only the absolute core message.\n\nContent:\n${truncated}`;
    case 'short':
      return `Write a single paragraph summary covering the main points and conclusions.\n\nContent:\n${truncated}`;
    case 'medium':
      return `Write a half-page summary preserving key arguments, evidence, and the document's structure. Use markdown formatting.\n\nContent:\n${truncated}`;
    case 'detailed':
      return `Write a comprehensive summary at roughly 20-30% of the original length. Retain nuance, examples, and supporting details. Use markdown formatting with headings.\n\nContent:\n${truncated}`;
    case 'custom':
      return `Follow these instructions to process the content below.\n\nInstructions: ${customInstruction ?? ''}\n\nContent:\n${truncated}`;
  }
}

export const summarizationService = {
  async summarize(
    content: string,
    level: SummaryLevel,
    customInstruction?: string
  ): Promise<string> {
    const prompt = buildPrompt(content, level, customInstruction);
    const maxTokens = TOKEN_LIMITS[level];

    return complete(prompt, {
      maxTokens,
      temperature: 0.3,
      systemPrompt: SYSTEM_PROMPT
    });
  }
};
