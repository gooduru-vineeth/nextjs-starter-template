import OpenAI from 'openai';
import type { TTSProvider, Voice } from '../types';

const OPENAI_VOICES: Voice[] = [
  {
    id: 'alloy',
    name: 'Alloy',
    language: 'en',
    gender: 'neutral',
    provider: 'openai',
    previewUrl: null
  },
  {
    id: 'echo',
    name: 'Echo',
    language: 'en',
    gender: 'male',
    provider: 'openai',
    previewUrl: null
  },
  {
    id: 'fable',
    name: 'Fable',
    language: 'en',
    gender: 'neutral',
    provider: 'openai',
    previewUrl: null
  },
  {
    id: 'onyx',
    name: 'Onyx',
    language: 'en',
    gender: 'male',
    provider: 'openai',
    previewUrl: null
  },
  {
    id: 'nova',
    name: 'Nova',
    language: 'en',
    gender: 'female',
    provider: 'openai',
    previewUrl: null
  },
  {
    id: 'shimmer',
    name: 'Shimmer',
    language: 'en',
    gender: 'female',
    provider: 'openai',
    previewUrl: null
  }
];

let clientInstance: OpenAI | null = null;

function getClient(): OpenAI {
  if (!clientInstance) {
    clientInstance = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return clientInstance;
}

type OpenAIVoice = 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer';

const VALID_VOICE_IDS = new Set<string>([
  'alloy',
  'echo',
  'fable',
  'onyx',
  'nova',
  'shimmer'
]);

export const openaiTTSProvider: TTSProvider = {
  id: 'openai',
  name: 'OpenAI',

  async synthesize(
    text: string,
    voiceId: string,
    speed: number
  ): Promise<ArrayBuffer> {
    const clampedSpeed = Math.min(4.0, Math.max(0.25, speed));
    const validVoice: OpenAIVoice = VALID_VOICE_IDS.has(voiceId)
      ? (voiceId as OpenAIVoice)
      : 'alloy';

    const response = await getClient().audio.speech.create({
      model: 'tts-1',
      voice: validVoice,
      speed: clampedSpeed,
      input: text,
      response_format: 'mp3'
    });

    return response.arrayBuffer();
  },

  listVoices(): Voice[] {
    return OPENAI_VOICES;
  }
};
