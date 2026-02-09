export type SummaryLevel = 'brief' | 'medium' | 'detailed' | 'custom';

export interface AIProvider {
  summarize(
    content: string,
    level: SummaryLevel,
    customPrompt?: string
  ): Promise<string>;
  askQuestion(content: string, question: string): Promise<string>;
  extractKeyPoints(content: string, count?: number): Promise<string[]>;
  translate(content: string, targetLanguage: string): Promise<string>;
  simplify(content: string, level: string): Promise<string>;
}
