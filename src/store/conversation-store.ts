import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { Conversation } from '@/lib/db/schema';
import type {
  CreateConversationInput,
  UpdateConversationInput
} from '@/features/conversations/types';

interface ConversationState {
  conversations: Conversation[];
  selectedConversation: Conversation | null;
  isLoading: boolean;
  error: string | null;
}

interface ConversationActions {
  fetchConversations: (projectId: string) => Promise<void>;
  createConversation: (
    projectId: string,
    input: Omit<CreateConversationInput, 'projectId'>
  ) => Promise<Conversation | null>;
  updateConversation: (
    id: string,
    input: UpdateConversationInput
  ) => Promise<void>;
  deleteConversation: (id: string) => Promise<void>;
  selectConversation: (conversation: Conversation | null) => void;
  reset: () => void;
}

type ConversationStore = ConversationState & ConversationActions;

const initialState: ConversationState = {
  conversations: [],
  selectedConversation: null,
  isLoading: false,
  error: null
};

export const useConversationStore = create<ConversationStore>()(
  immer((set) => ({
    ...initialState,

    fetchConversations: async (projectId): Promise<void> => {
      set((state) => {
        state.isLoading = true;
        state.error = null;
      });
      try {
        const response = await fetch(
          `/api/projects/${projectId}/conversations`
        );
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to fetch conversations');
        }
        const conversations: Conversation[] = await response.json();
        set((state) => {
          state.conversations = conversations;
          state.isLoading = false;
        });
      } catch (error) {
        set((state) => {
          state.error =
            error instanceof Error
              ? error.message
              : 'Failed to fetch conversations';
          state.isLoading = false;
        });
      }
    },

    createConversation: async (
      projectId,
      input
    ): Promise<Conversation | null> => {
      set((state) => {
        state.isLoading = true;
        state.error = null;
      });
      try {
        const response = await fetch(
          `/api/projects/${projectId}/conversations`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(input)
          }
        );
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to create conversation');
        }
        const conversation: Conversation = await response.json();
        set((state) => {
          state.conversations.push(conversation);
          state.isLoading = false;
        });
        return conversation;
      } catch (error) {
        set((state) => {
          state.error =
            error instanceof Error
              ? error.message
              : 'Failed to create conversation';
          state.isLoading = false;
        });
        return null;
      }
    },

    updateConversation: async (id, input): Promise<void> => {
      set((state) => {
        state.error = null;
      });
      try {
        const response = await fetch(`/api/conversations/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input)
        });
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to update conversation');
        }
        const updated: Conversation = await response.json();
        set((state) => {
          const index = state.conversations.findIndex((c) => c.id === id);
          if (index !== -1) {
            state.conversations[index] = updated;
          }
          if (state.selectedConversation?.id === id) {
            state.selectedConversation = updated;
          }
        });
      } catch (error) {
        set((state) => {
          state.error =
            error instanceof Error
              ? error.message
              : 'Failed to update conversation';
        });
      }
    },

    deleteConversation: async (id): Promise<void> => {
      set((state) => {
        state.error = null;
      });
      try {
        const response = await fetch(`/api/conversations/${id}`, {
          method: 'DELETE'
        });
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to delete conversation');
        }
        set((state) => {
          state.conversations = state.conversations.filter((c) => c.id !== id);
          if (state.selectedConversation?.id === id) {
            state.selectedConversation = null;
          }
        });
      } catch (error) {
        set((state) => {
          state.error =
            error instanceof Error
              ? error.message
              : 'Failed to delete conversation';
        });
      }
    },

    selectConversation: (conversation): void => {
      set((state) => {
        state.selectedConversation = conversation;
      });
    },

    reset: (): void => {
      set(() => initialState);
    }
  }))
);
