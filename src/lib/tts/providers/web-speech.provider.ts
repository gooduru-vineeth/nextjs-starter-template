import type { TTSProvider, TTSOptions, Voice } from '../types';

export class WebSpeechProvider implements TTSProvider {
  id = 'web-speech';
  name = 'Browser Built-in';
  type = 'local' as const;

  private synth: SpeechSynthesis | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;

  private getSynth(): SpeechSynthesis {
    if (!this.synth) {
      if (typeof window === 'undefined' || !window.speechSynthesis) {
        throw new Error('Speech synthesis not available in this environment');
      }
      this.synth = window.speechSynthesis;
    }
    return this.synth;
  }

  async synthesize(
    text: string,
    voiceId: string,
    options?: TTSOptions
  ): Promise<void> {
    const synth = this.getSynth();

    return new Promise((resolve, reject) => {
      this.stop();

      const utterance = new SpeechSynthesisUtterance(text);
      this.currentUtterance = utterance;

      const voices = synth.getVoices();
      const voice = voices.find((v) => v.voiceURI === voiceId);
      if (voice) {
        utterance.voice = voice;
      }

      utterance.rate = options?.speed ?? 1.0;
      utterance.pitch = options?.pitch ?? 1.0;

      utterance.onend = () => {
        this.currentUtterance = null;
        resolve();
      };

      utterance.onerror = (event) => {
        this.currentUtterance = null;
        if (event.error === 'canceled' || event.error === 'interrupted') {
          resolve();
        } else {
          reject(new Error(`Speech synthesis error: ${event.error}`));
        }
      };

      synth.speak(utterance);
    });
  }

  stop(): void {
    if (this.synth) {
      this.synth.cancel();
    }
    this.currentUtterance = null;
  }

  async getVoices(): Promise<Voice[]> {
    const synth = this.getSynth();

    return new Promise((resolve) => {
      const mapVoices = () => {
        const browserVoices = synth.getVoices();
        const voices: Voice[] = browserVoices.map((v) => ({
          id: v.voiceURI,
          name: v.name,
          language: v.lang,
          accent: v.lang.split('-')[1] ?? '',
          gender: 'neutral',
          description: `${v.name} (${v.lang})${v.localService ? ' - Local' : ''}`,
          providerId: this.id,
          isLocal: v.localService
        }));
        resolve(voices);
      };

      const existingVoices = synth.getVoices();
      if (existingVoices.length > 0) {
        mapVoices();
      } else {
        synth.addEventListener('voiceschanged', mapVoices, { once: true });
        setTimeout(mapVoices, 1000);
      }
    });
  }
}
