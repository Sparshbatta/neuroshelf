import { create } from 'zustand';
import { documentService } from '../services/documentService';

export const useDocumentStore = create((set, get) => ({
  documents: [],
  selectedDocId: null,
  inspectedDocId: null,
  inspectedDocument: null,
  isRefreshing: false,
  backendConnected: false,
  docError: null,

  clearError: () => set({ docError: null }),

  setSelectedDocId: (docId, { toggle = true } = {}) =>
    set((state) => ({
      selectedDocId: toggle && state.selectedDocId === docId ? null : docId,
    })),

  clearDocScope: () => set({ selectedDocId: null }),

  clearInspectedDocument: () => set({ inspectedDocId: null, inspectedDocument: null }),

  fetchDocuments: async () => {
    set({ isRefreshing: true, docError: null });
    try {
      const list = await documentService.listDocuments();
      const safeList = Array.isArray(list) ? list : [];
      const currentSelected = get().selectedDocId;
      set({
        documents: safeList,
        selectedDocId:
          currentSelected && safeList.some((d) => d.id === currentSelected)
            ? currentSelected
            : null,
        backendConnected: true,
        isRefreshing: false,
      });
    } catch (err) {
      // Do not overwrite auth redirect state with a scary banner if 401
      if (err?.status === 401) {
        set({ isRefreshing: false, documents: [], selectedDocId: null });
        return;
      }
      set({
        backendConnected: false,
        documents: [],
        selectedDocId: null,
        isRefreshing: false,
        docError: err?.message || 'Failed to fetch documents from backend.',
      });
    }
  },

  addUploadedDocuments: (returnedDocs) => {
    if (Array.isArray(returnedDocs) && returnedDocs.length > 0) {
      set((state) => ({
        documents: [
          ...returnedDocs,
          ...state.documents.filter((existing) => !returnedDocs.some((d) => d.id === existing.id)),
        ],
        backendConnected: true,
      }));
    }
    return get().fetchDocuments();
  },

  inspectDocument: async (doc) => {
    if (!doc?.id) return null;
    set({
      inspectedDocId: doc.id,
      inspectedDocument: doc,
      docError: null,
    });

    try {
      const fullMetadata = await documentService.getDocumentById(doc.id);
      if (fullMetadata && typeof fullMetadata === 'object') {
        set((state) =>
          state.inspectedDocId === doc.id
            ? { inspectedDocument: { ...state.inspectedDocument, ...fullMetadata } }
            : state
        );
      }
      return fullMetadata;
    } catch (err) {
      if (err?.status !== 401) {
        set({ docError: err?.message || 'Failed to load document metadata.' });
      }
      return null;
    }
  },

  deleteDocument: async (doc) => {
    if (!doc?.id) return false;
    set({ docError: null });
    try {
      await documentService.deleteDocument(doc.id);
      set((state) => ({
        documents: state.documents.filter((d) => d.id !== doc.id),
        selectedDocId: state.selectedDocId === doc.id ? null : state.selectedDocId,
        inspectedDocId: state.inspectedDocId === doc.id ? null : state.inspectedDocId,
        inspectedDocument: state.inspectedDocId === doc.id ? null : state.inspectedDocument,
      }));
      return true;
    } catch (err) {
      if (err?.status !== 401) {
        set({ docError: err?.message || 'Failed to delete document.' });
      }
      return false;
    }
  },

  reset: () =>
    set({
      documents: [],
      selectedDocId: null,
      inspectedDocId: null,
      inspectedDocument: null,
      isRefreshing: false,
      backendConnected: false,
      docError: null,
    }),
}));
