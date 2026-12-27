import React, { useState, useEffect } from 'react';
import AuthScreen from './components/AuthScreen';
import DocumentSidebar from './components/DocumentSidebar';
import ChatWorkspace from './components/ChatWorkspace';
import UploadModal from './components/UploadModal';
import SearchModal from './components/SearchModal';
import CitationPanel from './components/CitationPanel';
import { UNAUTHORIZED_EVENT } from './services/authService';
import { useAuthStore } from './store/useAuthStore';
import { useDocumentStore } from './store/useDocumentStore';
import { useChatStore } from './store/useChatStore';

export default function App() {
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('neuroshelf-theme') === 'dark';
  });

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const token = useAuthStore((s) => s.token);
  const handleUnauthorized = useAuthStore((s) => s.handleUnauthorized);

  const fetchDocuments = useDocumentStore((s) => s.fetchDocuments);
  const docError = useDocumentStore((s) => s.docError);
  const clearDocError = useDocumentStore((s) => s.clearError);
  const resetDocuments = useDocumentStore((s) => s.reset);

  const chatError = useChatStore((s) => s.chatError);
  const clearChatError = useChatStore((s) => s.clearError);
  const resetChat = useChatStore((s) => s.reset);
  const fetchConversations = useChatStore((s) => s.fetchConversations);

  const errorBanner = docError || chatError;

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('neuroshelf-theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('neuroshelf-theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    const onUnauthorized = (event) => {
      resetChat();
      resetDocuments();
      setUploadModalOpen(false);
      setSearchModalOpen(false);
      setMobileSidebarOpen(false);
      handleUnauthorized(event?.detail?.message);
    };

    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [handleUnauthorized, resetChat, resetDocuments]);

  useEffect(() => {
    if (isAuthenticated && token) {
      fetchDocuments();
      fetchConversations();
    }
  }, [isAuthenticated, token, fetchDocuments, fetchConversations]);

  const toggleDarkMode = () => setDarkMode((d) => !d);

  if (!isAuthenticated || !token) {
    return <AuthScreen darkMode={darkMode} onToggleDarkMode={toggleDarkMode} />;
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#FAF9F6] dark:bg-[#171615] text-[#1F1E1C] dark:text-[#ECEAE4]">
      {errorBanner && (
        <div className="px-4 py-2 text-xs bg-red-600/15 border-b border-red-500/40 text-red-700 dark:text-red-300 flex items-center justify-between">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => {
              clearDocError();
              clearChatError();
            }}
            className="ml-4 underline font-medium cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex-1 min-h-0 flex overflow-hidden">
        <DocumentSidebar
          onOpenUploadModal={() => setUploadModalOpen(true)}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <ChatWorkspace
          onOpenSearchModal={() => setSearchModalOpen(true)}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
        />

        <CitationPanel />
      </div>

      <UploadModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
      />

      <SearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
      />
    </div>
  );
}
