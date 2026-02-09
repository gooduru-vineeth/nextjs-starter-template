import { openaiTTSProvider } from '../providers/openai-tts.provider';
import type { TTSProvider, Voice } from '../types';

const providers = new Map<string, TTSProvider>([['openai', openaiTTSProvider]]);

export const ttsService = {
  getProvider(providerId: string): TTSProvider {
    const provider = providers.get(providerId);
    if (!provider) {
      throw new Error(`TTS provider "${providerId}" not found`);
    }
    return provider;
  },

  getDefaultProvider(): TTSProvider {
    return openaiTTSProvider;
  },

  async synthesize(
    text: string,
    voiceId: string,
    speed: number,
    providerId?: string
  ): Promise<ArrayBuffer> {
    const provider = providerId
      ? this.getProvider(providerId)
      : this.getDefaultProvider();
    return provider.synthesize(text, voiceId, speed);
  },

  listAllVoices(): Voice[] {
    const allVoices: Voice[] = [];
    providers.forEach((provider) => {
      allVoices.push(...provider.listVoices());
    });
    return allVoices;
  }
};
