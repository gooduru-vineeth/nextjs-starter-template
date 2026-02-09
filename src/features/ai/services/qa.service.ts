import { chatComplete, type ChatMessage } from './ai-client';

const MAX_CONTENT_LENGTH = 80000;

const SYSTEM_PROMPT =
  "You are a helpful reading assistant. Answer questions based ONLY on the provided document content. When referencing specific parts, mention the section or paragraph. If the answer isn't in the document, say so. Be concise and accurate.";

export interface QAMessage {
  role: 'user' | 'assistant';
  content: string;
}

export const qaService = {
  async askQuestion(
    documentContent: string,
    question: string,
    history: QAMessage[] = []
  ): Promise<string> {
    const truncatedContent =
      documentContent.length > MAX_CONTENT_LENGTH
        ? documentContent.slice(0, MAX_CONTENT_LENGTH)
        : documentContent;

    const systemContent =
      SYSTEM_PROMPT +
      '\n\nDocument content:\n\n' +
      truncatedContent +
      "\n\n---\n\nAnswer the user's questions about this document.";

    const messages: ChatMessage[] = [
      { role: 'system', content: systemContent },
      ...history.map(
        (msg): ChatMessage => ({
          role: msg.role,
          content: msg.content
        })
      ),
      { role: 'user', content: question }
    ];

    return chatComplete(messages, {
      maxTokens: 1500,
      temperature: 0.3
    });
  }
};
