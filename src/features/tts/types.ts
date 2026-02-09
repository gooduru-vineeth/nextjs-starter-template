export interface Voice {
  id: string;
  name: string;
  language: string;
  gender: 'male' | 'female' | 'neutral';
  provider: string;
  previewUrl: string | null;
}

export interface TTSProvider {
  id: string;
  name: string;
  synthesize(
    text: string,
    voiceId: string,
    speed: number
  ): Promise<ArrayBuffer>;
  listVoices(): Voice[];
}

export interface TTSChunk {
  text: string;
  paragraphIndex: number;
  startOffset: number;
  endOffset: number;
}
