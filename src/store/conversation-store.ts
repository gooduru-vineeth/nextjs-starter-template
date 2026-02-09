'use client'

import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

interface ConversationItem {
  id: string
  projectId: string
  title: string
  sourceType: 'text' | 'upload' | 'url'
  wordCount: number | null
  estimatedReadTime: number | null
  status: 'processing' | 'ready' | 'error'
  errorMessage: string | null
  createdAt: string
}

interface ConversationState {
  conversations: ConversationItem[]
  activeConversationId: string | null
  isLoading: boolean
  error: string | null
}

interface ConversationActions {
  setConversations: (conversations: ConversationItem[]) => void
  setActiveConversationId: (id: string | null) => void
  addConversation: (conversation: ConversationItem) => void
  updateConversation: (
    id: string,
    updates: Partial<ConversationItem>
  ) => void
  removeConversation: (id: string) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  fetchConversations: (projectId: string) => Promise<void>
  reset: () => void
}

type ConversationStore = ConversationState & ConversationActions

const initialState: ConversationState = {
  conversations: [],
  activeConversationId: null,
  isLoading: false,
  error: null
}

export const useConversationStore = create<ConversationStore>()(
  immer((set) => ({
    ...initialState,

    setConversations: (conversations) =>
      set((state) => {
        state.conversations = conversations
        state.isLoading = false
      }),

    setActiveConversationId: (id) =>
      set((state) => {
        state.activeConversationId = id
      }),

    addConversation: (conversation) =>
      set((state) => {
        state.conversations.push(conversation)
      }),

    updateConversation: (id, updates) =>
      set((state) => {
        const index = state.conversations.findIndex((c) => c.id === id)
        if (index !== -1) {
          Object.assign(state.conversations[index], updates)
        }
      }),

    removeConversation: (id) =>
      set((state) => {
        state.conversations = state.conversations.filter(
          (c) => c.id !== id
        )
        if (state.activeConversationId === id) {
          state.activeConversationId = null
        }
      }),

    setLoading: (loading) =>
      set((state) => {
        state.isLoading = loading
      }),

    setError: (error) =>
      set((state) => {
        state.error = error
      }),

    fetchConversations: async (projectId: string) => {
      set((state) => {
        state.isLoading = true
        state.error = null
      })
      try {
        const response = await fetch(
          `/api/projects/${projectId}/conversations`
        )
        if (!response.ok)
          throw new Error('Failed to fetch conversations')
        const data = await response.json()
        set((state) => {
          state.conversations = data.conversations
          state.isLoading = false
        })
      } catch (error) {
        set((state) => {
          state.error =
            error instanceof Error ? error.message : 'Unknown error'
          state.isLoading = false
        })
      }
    },

    reset: () => set(() => initialState)
  }))
)
