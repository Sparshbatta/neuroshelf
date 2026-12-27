import { create } from 'zustand';
import {
  queryChat,
  streamChatQuery,
  getConversations,
  getConversationMessages,
  deleteConversation as deleteConversationRequest,
} from '../services/chatService';
import { useDocumentStore } from './useDocumentStore';

export const useChatStore = create((set, get) => ({
  conversations: [],
  isLoadingConversations: false,
  isLoadingMessages: false,

  messages: [],
  conversationId: null,
  isStreaming: false,
  useStreamingMode: true,
  activeCitation: null,
  isCitationPanelOpen: false,
  abortController: null,
  chatError: null,

  clearError: () => set({ chatError: null }),

  setUseStreamingMode: (value) => set({ useStreamingMode: Boolean(value) }),

  openCitation: (citation) => {
    useDocumentStore.getState().clearInspectedDocument();
    set({
      activeCitation: citation,
      isCitationPanelOpen: true,
    });
  },

  openDocumentPanel: () =>
    set({
      activeCitation: null,
      isCitationPanelOpen: true,
    }),

  closeCitationPanel: () => {
    useDocumentStore.getState().clearInspectedDocument();
    set({
      activeCitation: null,
      isCitationPanelOpen: false,
    });
  },

  stopStreaming: () => {
    const controller = get().abortController;
    controller?.abort();
    set({ abortController: null, isStreaming: false });
  },

  resetConversation: () => {
    get().abortController?.abort();
    set({
      messages: [],
      conversationId: null,
      isStreaming: false,
      isLoadingMessages: false,
      abortController: null,
      chatError: null,
    });
  },

  fetchConversations: async () => {
    set({ isLoadingConversations: true });
    try {
      const list = await getConversations();
      set({
        conversations: Array.isArray(list) ? list : [],
        isLoadingConversations: false,
      });
    } catch (err) {
      if (err?.status === 401) {
        set({ isLoadingConversations: false, conversations: [] });
        return;
      }
      set({
        isLoadingConversations: false,
        chatError: err?.message || 'Failed to load conversations.',
      });
    }
  },

  loadConversation: async (targetConversationId) => {
    if (!targetConversationId) return;
    get().abortController?.abort();

    set({
      isLoadingMessages: true,
      isStreaming: false,
      abortController: null,
      chatError: null,
      conversationId: targetConversationId,
    });

    try {
      const rawMessages = await getConversationMessages(targetConversationId);
      const mapped = (Array.isArray(rawMessages) ? rawMessages : [])
        .filter((msg) => msg?.messageType !== 'SYSTEM')
        .map((msg, idx) => ({
          id: msg.id != null ? `persisted-${msg.id}` : `persisted-${targetConversationId}-${idx}`,
          role: msg.messageType === 'USER' ? 'user' : 'assistant',
          content: msg.content ?? '',
          citations: [],
          responseTimeMs: null,
          createdAt: msg.createdAt ?? null,
        }));

      set({
        messages: mapped,
        isLoadingMessages: false,
      });
    } catch (err) {
      if (err?.status === 401) {
        set({ isLoadingMessages: false });
        return;
      }
      set({
        isLoadingMessages: false,
        chatError: err?.message || 'Failed to load conversation messages.',
      });
    }
  },

  deleteConversation: async (targetConversationId) => {
    if (!targetConversationId) return false;
    set({ chatError: null });
    try {
      await deleteConversationRequest(targetConversationId);
      set((state) => {
        const isActive = state.conversationId === targetConversationId;
        if (isActive) {
          state.abortController?.abort();
        }
        return {
          conversations: state.conversations.filter((c) => c.id !== targetConversationId),
          ...(isActive
            ? {
                conversationId: null,
                messages: [],
                isStreaming: false,
                abortController: null,
              }
            : {}),
        };
      });
      return true;
    } catch (err) {
      if (err?.status !== 401) {
        set({ chatError: err?.message || 'Failed to delete conversation.' });
      }
      return false;
    }
  },

  sendMessage: async (text, { documentId = undefined, streaming = undefined } = {}) => {
    const trimmed = (text || '').trim();
    if (!trimmed || get().isStreaming) return;

    const activeStreaming = streaming ?? get().useStreamingMode;
    const activeMode = activeStreaming ? 'stream' : 'query';
    const existingConversationId = get().conversationId;
    const activeConversationId =
      existingConversationId || crypto.randomUUID?.() || `${Date.now()}`;

    const userMsg = {
      id: `msg-user-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    const assistantId = `msg-ai-${Date.now() + 1}`;
    const assistantMsg = {
      id: assistantId,
      role: 'assistant',
      content: '',
      citations: [],
      responseTimeMs: null,
      mode: activeMode,
    };

    const controller = new AbortController();

    set((state) => ({
      chatError: null,
      conversationId: activeConversationId,
      messages: [...state.messages, userMsg, assistantMsg],
      isStreaming: true,
      abortController: controller,
    }));

    const targetDocumentId =
      documentId !== undefined ? documentId : useDocumentStore.getState().selectedDocId;

    const payload = {
      question: trimmed,
      documentId: targetDocumentId,
      conversationId: activeConversationId,
    };

    const startedAt = performance.now();
    let pendingContent = '';
    let rafId = null;

    const flushContent = () => {
      rafId = null;
      if (!pendingContent) return;
      const delta = pendingContent;
      pendingContent = '';
      set((state) => ({
        messages: state.messages.map((m) =>
          m.id === assistantId ? { ...m, content: `${m.content}${delta}` } : m
        ),
      }));
    };

    const enqueueToken = (chunkText) => {
      if (!chunkText) return;
      pendingContent += chunkText;
      if (rafId === null) {
        rafId = requestAnimationFrame(flushContent);
      }
    };

    let succeeded = false;

    try {
      if (activeStreaming) {
        const result = await streamChatQuery(payload, {
          signal: controller.signal,
          onToken: enqueueToken,
          onCitations: (citations) => {
            set((state) => ({
              messages: state.messages.map((m) =>
                m.id === assistantId ? { ...m, citations } : m
              ),
            }));
          },
        });

        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        flushContent();

        const elapsedMs = Math.round(performance.now() - startedAt);
        set((state) => ({
          conversationId: result?.conversationId || state.conversationId,
          messages: state.messages.map((m) =>
            m.id === assistantId ? { ...m, responseTimeMs: elapsedMs } : m
          ),
        }));
        succeeded = true;
      } else {
        const res = await queryChat(payload);
        const elapsedMs =
          typeof res?.responseTimeMs === 'number'
            ? res.responseTimeMs
            : Math.round(performance.now() - startedAt);

        set((state) => ({
          conversationId: res?.conversationId || state.conversationId,
          messages: state.messages.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: res?.answer ?? '',
                  citations: Array.isArray(res?.citations) ? res.citations : [],
                  responseTimeMs: elapsedMs,
                }
              : m
          ),
        }));
        succeeded = true;
      }
    } catch (err) {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      flushContent();

      if (err?.name !== 'AbortError' && err?.status !== 401) {
        const errMsg = err?.message || 'Failed to fetch response from backend.';
        set((state) => ({
          chatError: errMsg,
          messages: state.messages.map((m) =>
            m.id === assistantId
              ? { ...m, content: m.content || `Error: ${errMsg}` }
              : m
          ),
        }));
      }
    } finally {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      flushContent();
      set({ abortController: null, isStreaming: false });
      if (succeeded) {
        get().fetchConversations();
      }
    }
  },

  reset: () => {
    get().abortController?.abort();
    set({
      conversations: [],
      isLoadingConversations: false,
      isLoadingMessages: false,
      messages: [],
      conversationId: null,
      isStreaming: false,
      activeCitation: null,
      isCitationPanelOpen: false,
      abortController: null,
      chatError: null,
    });
  },
}));
