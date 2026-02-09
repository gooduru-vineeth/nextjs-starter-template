import { complete } from './ai-client';

const MAX_CONTENT_LENGTH = 80000;

export const takeawaysService = {
  async extractTakeaways(content: string): Promise<string> {
    const truncatedContent =
      content.length > MAX_CONTENT_LENGTH
        ? content.slice(0, MAX_CONTENT_LENGTH)
        : content;

    const prompt =
      'Extract the most important key takeaways from this content. Return them as a numbered markdown list. Focus on main findings, recommendations, action items, and critical facts. Limit to 5-10 takeaways.\n\nContent:\n' +
      truncatedContent;

    return complete(prompt, {
      maxTokens: 1500,
      temperature: 0.3,
      systemPrompt:
        "You are a precise content analysis assistant. Extract only what is in the content. Do not add information that isn't present."
    });
  }
};
