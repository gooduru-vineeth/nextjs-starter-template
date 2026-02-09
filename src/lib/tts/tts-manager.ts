import type {
  TTSProvider,
  TTSOptions,
  TTSEvent,
  TTSEventHandler,
  Voice
} from './types';
import { WebSpeechProvider } from './providers/web-speech.provider';
import type { Sentence } from '@/features/conversations/services/content-parser.service';

export class TTSManager {
  private provider: TTSProvider;
  private sentences: Sentence[] = [];
  private currentIndex = 0;
  private isPlaying = false;
  private isPaused = false;
  private speed = 1.0;
  private voiceId = '';
  private listeners: TTSEventHandler[] = [];
  private aborted = false;

  constructor(provider?: TTSProvider) {
    this.provider = provider ?? new WebSpeechProvider();
  }

  on(handler: TTSEventHandler): () => void {
    this.listeners.push(handler);
    return () => {
      this.listeners = this.listeners.filter((h) => h !== handler);
    };
  }

  private emit(event: TTSEvent): void {
    for (const handler of this.listeners) {
      handler(event);
    }
  }

  setSentences(sentences: Sentence[]): void {
    this.sentences = sentences;
  }

  setSpeed(speed: number): void {
    this.speed = Math.max(0.5, Math.min(4.0, speed));
  }

  setVoice(voiceId: string): void {
    this.voiceId = voiceId;
  }

  setProvider(provider: TTSProvider): void {
    this.stop();
    this.provider = provider;
  }

  getCurrentIndex(): number {
    return this.currentIndex;
  }

  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  async play(startIndex?: number): Promise<void> {
    if (startIndex !== undefined) {
      this.currentIndex = startIndex;
    }

    this.isPlaying = true;
    this.isPaused = false;
    this.aborted = false;

    this.emit({ type: 'resume' });

    await this.playFromCurrent();
  }

  pause(): void {
    this.isPaused = true;
    this.isPlaying = false;
    this.provider.stop();
    this.emit({ type: 'pause' });
  }

  stop(): void {
    this.aborted = true;
    this.isPlaying = false;
    this.isPaused = false;
    this.provider.stop();
  }

  async skipForward(): Promise<void> {
    if (this.currentIndex < this.sentences.length - 1) {
      this.provider.stop();
      this.currentIndex++;
      if (this.isPlaying) {
        await this.play(this.currentIndex);
      } else {
        this.emit({
          type: 'sentenceStart',
          sentenceIndex: this.currentIndex
        });
      }
    }
  }

  async skipBackward(): Promise<void> {
    if (this.currentIndex > 0) {
      this.provider.stop();
      this.currentIndex--;
      if (this.isPlaying) {
        await this.play(this.currentIndex);
      } else {
        this.emit({
          type: 'sentenceStart',
          sentenceIndex: this.currentIndex
        });
      }
    }
  }

  seekToSentence(index: number): void {
    if (index >= 0 && index < this.sentences.length) {
      this.provider.stop();
      this.currentIndex = index;
      this.emit({ type: 'sentenceStart', sentenceIndex: index });
    }
  }

  async getVoices(): Promise<Voice[]> {
    return this.provider.getVoices();
  }

  private async playFromCurrent(): Promise<void> {
    const options: TTSOptions = { speed: this.speed };

    while (
      this.currentIndex < this.sentences.length &&
      !this.aborted &&
      !this.isPaused
    ) {
      const sentence = this.sentences[this.currentIndex];

      this.emit({
        type: 'sentenceStart',
        sentenceIndex: this.currentIndex
      });

      try {
        await this.provider.synthesize(sentence.text, this.voiceId, options);
      } catch (error) {
        if (this.aborted || this.isPaused) break;

        this.emit({
          type: 'error',
          error: error instanceof Error ? error.message : 'Synthesis failed'
        });
        break;
      }

      if (this.aborted || this.isPaused) break;

      this.emit({
        type: 'sentenceEnd',
        sentenceIndex: this.currentIndex
      });

      this.currentIndex++;
    }

    if (
      this.currentIndex >= this.sentences.length &&
      !this.aborted &&
      !this.isPaused
    ) {
      this.isPlaying = false;
      this.emit({ type: 'complete' });
    }
  }

  destroy(): void {
    this.stop();
    this.listeners = [];
    this.sentences = [];
  }
}
