import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { Conversation } from '@/lib/db/schema';
import type { ParsedContent } from '@/features/conversations/services/content-parser.service';

interface TextSettings {
  fontSize: number;
  fontFamily: string;
  lineSpacing: number;
  theme: string;
}

interface ReaderState {
  conversation: Conversation | null;
  parsedContent: ParsedContent | null;
  currentSentenceIndex: number;
  currentParagraphIndex: number;
  isPlaying: boolean;
  activeContentType: 'original' | string;
  textSettings: TextSettings;
}

interface ReaderActions {
  setConversation: (conversation: Conversation) => void;
  setParsedContent: (content: ParsedContent) => void;
  setCurrentSentence: (index: number) => void;
  setCurrentParagraph: (index: number) => void;
  setIsPlaying: (playing: boolean) => void;
  setActiveContentType: (type: string) => void;
  updateTextSettings: (settings: Partial<TextSettings>) => void;
  jumpToOffset: (offset: number) => void;
  reset: () => void;
}

type ReaderStore = ReaderState & ReaderActions;

const initialState: ReaderState = {
  conversation: null,
  parsedContent: null,
  currentSentenceIndex: 0,
  currentParagraphIndex: 0,
  isPlaying: false,
  activeContentType: 'original',
  textSettings: {
    fontSize: 16,
    fontFamily: 'system',
    lineSpacing: 1.5,
    theme: 'system'
  }
};

export const useReaderStore = create<ReaderStore>()(
  immer((set) => ({
    ...initialState,

    setConversation: (conversation) =>
      set((state) => {
        state.conversation = conversation;
      }),

    setParsedContent: (content) =>
      set((state) => {
        state.parsedContent = content;
      }),

    setCurrentSentence: (index) =>
      set((state) => {
        state.currentSentenceIndex = index;
        if (state.parsedContent?.sentences[index]) {
          state.currentParagraphIndex =
            state.parsedContent.sentences[index].paragraphIndex;
        }
      }),

    setCurrentParagraph: (index) =>
      set((state) => {
        state.currentParagraphIndex = index;
      }),

    setIsPlaying: (playing) =>
      set((state) => {
        state.isPlaying = playing;
      }),

    setActiveContentType: (type) =>
      set((state) => {
        state.activeContentType = type;
      }),

    updateTextSettings: (settings) =>
      set((state) => {
        Object.assign(state.textSettings, settings);
      }),

    jumpToOffset: (offset) =>
      set((state) => {
        if (!state.parsedContent) return;
        const sentenceIndex = state.parsedContent.sentences.findIndex(
          (s) => s.startOffset <= offset && s.endOffset >= offset
        );
        if (sentenceIndex >= 0) {
          state.currentSentenceIndex = sentenceIndex;
          state.currentParagraphIndex =
            state.parsedContent.sentences[sentenceIndex].paragraphIndex;
        }
      }),

    reset: () => set(() => initialState)
  }))
);
