'use client'

import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

interface ContentBlockItem {
  id: string
  blockType: 'heading' | 'paragraph' | 'list' | 'quote' | 'code'
  headingLevel: number | null
  content: string
  plainText: string
  wordCount: number | null
  sortOrder: number | null
}

type PlaybackStatus = 'idle' | 'playing' | 'paused'
type ReadingMode = 'read' | 'listen' | 'both'

interface ReaderState {
  blocks: ContentBlockItem[]
  activeBlockIndex: number
  playbackStatus: PlaybackStatus
  playbackSpeed: number
  readingMode: ReadingMode
  fontSize: number
  percentage: number
  isProgressLoaded: boolean
}

interface ReaderActions {
  setBlocks: (blocks: ContentBlockItem[]) => void
  setActiveBlockIndex: (index: number) => void
  setPlaybackStatus: (status: PlaybackStatus) => void
  setPlaybackSpeed: (speed: number) => void
  setReadingMode: (mode: ReadingMode) => void
  setFontSize: (size: number) => void
  setPercentage: (percentage: number) => void
  setProgressLoaded: (loaded: boolean) => void
  nextBlock: () => void
  previousBlock: () => void
  reset: () => void
}

type ReaderStore = ReaderState & ReaderActions

const initialState: ReaderState = {
  blocks: [],
  activeBlockIndex: 0,
  playbackStatus: 'idle',
  playbackSpeed: 1,
  readingMode: 'both',
  fontSize: 16,
  percentage: 0,
  isProgressLoaded: false
}

export const useReaderStore = create<ReaderStore>()(
  immer((set) => ({
    ...initialState,

    setBlocks: (blocks) =>
      set((state) => {
        state.blocks = blocks
      }),

    setActiveBlockIndex: (index) =>
      set((state) => {
        state.activeBlockIndex = index
      }),

    setPlaybackStatus: (status) =>
      set((state) => {
        state.playbackStatus = status
      }),

    setPlaybackSpeed: (speed) =>
      set((state) => {
        state.playbackSpeed = speed
      }),

    setReadingMode: (mode) =>
      set((state) => {
        state.readingMode = mode
      }),

    setFontSize: (size) =>
      set((state) => {
        state.fontSize = size
      }),

    setPercentage: (percentage) =>
      set((state) => {
        state.percentage = percentage
      }),

    setProgressLoaded: (loaded) =>
      set((state) => {
        state.isProgressLoaded = loaded
      }),

    nextBlock: () =>
      set((state) => {
        if (state.activeBlockIndex < state.blocks.length - 1) {
          state.activeBlockIndex += 1
        }
      }),

    previousBlock: () =>
      set((state) => {
        if (state.activeBlockIndex > 0) {
          state.activeBlockIndex -= 1
        }
      }),

    reset: () => set(() => initialState)
  }))
)
