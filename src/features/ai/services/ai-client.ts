import OpenAI from 'openai';
import type { CompletionOptions } from '../types';

export type ChatMessage = OpenAI.Chat.ChatCompletionMessageParam;

interface ChatCompleteOptions {
  maxTokens?: number;
  temperature?: number;
}

let clientInstance: OpenAI | null = null;

function getClient(): OpenAI {
  if (!clientInstance) {
    clientInstance = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return clientInstance;
}

export async function complete(
  userPrompt: string,
  options: CompletionOptions = {}
): Promise<string> {
  const { maxTokens = 2000, temperature = 0.3, systemPrompt } = options;

  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [];
  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt });
  }
  messages.push({ role: 'user', content: userPrompt });

  const response = await getClient().chat.completions.create({
    model: 'gpt-4o-mini',
    messages,
    max_tokens: maxTokens,
    temperature
  });

  return response.choices[0]?.message?.content ?? '';
}

export async function chatComplete(
  messages: ChatMessage[],
  options: ChatCompleteOptions = {}
): Promise<string> {
  const { maxTokens = 1500, temperature = 0.3 } = options;

  const response = await getClient().chat.completions.create({
    model: 'gpt-4o-mini',
    messages,
    max_tokens: maxTokens,
    temperature
  });

  return response.choices[0]?.message?.content ?? '';
}
