export interface Voice {
  id: string;
  name: string;
  language: string;
  accent: string;
  gender: 'male' | 'female' | 'neutral';
  description: string;
  providerId: string;
  isLocal: boolean;
  previewUrl?: string;
}

export interface TTSOptions {
  speed: number;
  pitch?: number;
}

export interface TTSProvider {
  id: string;
  name: string;
  type: 'cloud' | 'local';
  synthesize(
    text: string,
    voiceId: string,
    options?: TTSOptions
  ): Promise<void>;
  stop(): void;
  getVoices(): Promise<Voice[]>;
}

export type TTSEventType =
  | 'sentenceStart'
  | 'sentenceEnd'
  | 'complete'
  | 'error'
  | 'pause'
  | 'resume';

export interface TTSEvent {
  type: TTSEventType;
  sentenceIndex?: number;
  error?: string;
}

export type TTSEventHandler = (event: TTSEvent) => void;
