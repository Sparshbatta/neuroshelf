import React, { useState } from 'react';
import {
  BookOpen,
  Upload,
  Search,
  FileText,
  Trash2,
  Eye,
  CheckCircle2,
  Circle,
  RefreshCw,
  X,
  Layers,
  LogOut,
  User as UserIcon,
  MessageSquare,
  Plus,
  Loader2,
} from 'lucide-react';
import { formatFileSize } from '../services/formatters';
import { useAuthStore } from '../store/useAuthStore';
import { useDocumentStore } from '../store/useDocumentStore';
import { useChatStore } from '../store/useChatStore';
import StatusBadge from './StatusBadge';

function formatRelativeTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';

  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

export default function DocumentSidebar({
  onOpenUploadModal,
  mobileOpen,
  onCloseMobile,
}) {
  const [activeTab, setActiveTab] = useState('documents'); // 'documents' | 'chats'
  const [filterText, setFilterText] = useState('');

  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const documents = useDocumentStore((s) => s.documents);
  const selectedDocId = useDocumentStore((s) => s.selectedDocId);
  const isRefreshing = useDocumentStore((s) => s.isRefreshing);
  const backendConnected = useDocumentStore((s) => s.backendConnected);
  const setSelectedDocId = useDocumentStore((s) => s.setSelectedDocId);
  const clearDocScope = useDocumentStore((s) => s.clearDocScope);
  const fetchDocuments = useDocumentStore((s) => s.fetchDocuments);
  const inspectDocument = useDocumentStore((s) => s.inspectDocument);
  const deleteDocument = useDocumentStore((s) => s.deleteDocument);
  const resetDocuments = useDocumentStore((s) => s.reset);

  const conversations = useChatStore((s) => s.conversations);
  const activeConversationId = useChatStore((s) => s.conversationId);
  const isLoadingConversations = useChatStore((s) => s.isLoadingConversations);
  const fetchConversations = useChatStore((s) => s.fetchConversations);
  const loadConversation = useChatStore((s) => s.loadConversation);
  const deleteConversation = useChatStore((s) => s.deleteConversation);
  const resetConversation = useChatStore((s) => s.resetConversation);
  const openDocumentPanel = useChatStore((s) => s.openDocumentPanel);
  const closeCitationPanel = useChatStore((s) => s.closeCitationPanel);
  const resetChat = useChatStore((s) => s.reset);

  const filteredDocs = documents.filter((doc) =>
    (doc.fileName || '').toLowerCase().includes(filterText.toLowerCase())
  );

  const filteredConversations = conversations.filter((conv) =>
    (conv.title || 'New Conversation').toLowerCase().includes(filterText.toLowerCase())
  );

  const selectedDoc = documents.find((d) => d.id === selectedDocId) || null;

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setFilterText('');
    if (tab === 'chats') {
      fetchConversations();
    }
  };

  const handleInspect = (doc) => {
    openDocumentPanel();
    inspectDocument(doc);
    onCloseMobile?.();
  };

  const handleDelete = async (doc) => {
    const wasInspected = useDocumentStore.getState().inspectedDocId === doc.id;
    const ok = await deleteDocument(doc);
    if (ok && wasInspected) {
      closeCitationPanel();
    }
  };

  const handleOpenConversation = (convId) => {
    loadConversation(convId);
    onCloseMobile?.();
  };

  const handleNewChat = () => {
    resetConversation();
    onCloseMobile?.();
  };

  const handleLogout = () => {
    resetChat();
    resetDocuments();
    logout();
    onCloseMobile?.();
  };

  const sidebarBody = (
    <div className="flex flex-col h-full bg-[#F4F2EC] dark:bg-[#1F1E1C] border-r border-[#E4DFD3] dark:border-[#2E2C29] w-80 select-none">
      {/* Brand Header */}
      <div className="px-4 pt-4 pb-3 border-b border-[#E4DFD3] dark:border-[#2E2C29]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#D97757] text-white flex items-center justify-center shadow-xs">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-lg font-semibold tracking-tight text-[#1F1E1C] dark:text-[#F4F2EC]">
                  NeuroShelf
                </h1>
                <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#D97757]/15 text-[#B44D2D] dark:text-[#F0987B]">
                  KB
                </span>
              </div>
              <p className="text-[11px] text-[#6B665E] dark:text-[#9C968C]">
                Personal AI Knowledge Base
              </p>
            </div>
          </div>

          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-[#6B665E] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Primary Action Button */}
        {activeTab === 'documents' ? (
          <button
            onClick={onOpenUploadModal}
            className="mt-3.5 w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#D97757] hover:bg-[#C26142] text-white text-sm font-medium transition-colors shadow-xs cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Documents</span>
          </button>
        ) : (
          <button
            onClick={handleNewChat}
            className="mt-3.5 w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#D97757] hover:bg-[#C26142] text-white text-sm font-medium transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat</span>
          </button>
        )}

        {/* Documents / Chats Tabs */}
        <div className="mt-3 p-1 rounded-xl bg-[#EAE6DC]/80 dark:bg-[#171615] grid grid-cols-2 gap-1 text-xs">
          <button
            type="button"
            onClick={() => handleTabChange('documents')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
              activeTab === 'documents'
                ? 'bg-[#FAF9F6] dark:bg-[#2A2825] text-[#1F1E1C] dark:text-[#F4F2EC] shadow-2xs'
                : 'text-[#6B665E] dark:text-[#9C968C] hover:text-[#1F1E1C] dark:hover:text-[#ECEAE4]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Files</span>
            <span className="text-[10px] font-mono opacity-75">({documents.length})</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('chats')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
              activeTab === 'chats'
                ? 'bg-[#FAF9F6] dark:bg-[#2A2825] text-[#1F1E1C] dark:text-[#F4F2EC] shadow-2xs'
                : 'text-[#6B665E] dark:text-[#9C968C] hover:text-[#1F1E1C] dark:hover:text-[#ECEAE4]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Chats</span>
            <span className="text-[10px] font-mono opacity-75">({conversations.length})</span>
          </button>
        </div>
      </div>

      {/* Filter & Refresh Controls */}
      <div className="px-4 py-3 border-b border-[#E4DFD3] dark:border-[#2E2C29] space-y-2">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#8A847A]" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder={
                activeTab === 'documents' ? 'Filter shelf files...' : 'Filter conversations...'
              }
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[#FAF9F6] dark:bg-[#171615] border border-[#DCD6C8] dark:border-[#34312D] text-[#1F1E1C] dark:text-[#ECEAE4] placeholder-[#8A847A] focus:outline-none focus:border-[#D97757]"
            />
          </div>

          <button
            type="button"
            onClick={activeTab === 'documents' ? fetchDocuments : fetchConversations}
            title={
              activeTab === 'documents'
                ? 'Sync with GET /api/v1/documents/user'
                : 'Sync with GET /api/v1/chats/conversations'
            }
            className="p-1.5 rounded-lg text-[#6B665E] dark:text-[#9C968C] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${
                (activeTab === 'documents' ? isRefreshing : isLoadingConversations)
                  ? 'animate-spin'
                  : ''
              }`}
            />
          </button>
        </div>

        {activeTab === 'documents' && selectedDoc && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#D97757]/10 border border-[#D97757]/25 text-[11px]">
            <span className="truncate text-[#B44D2D] dark:text-[#F0987B] font-medium">
              Scoped: {selectedDoc.fileName}
            </span>
            <button
              type="button"
              onClick={clearDocScope}
              className="text-[#B44D2D] dark:text-[#F0987B] hover:underline shrink-0 cursor-pointer"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Scrollable List Body */}
      <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2">
        {activeTab === 'documents' ? (
          filteredDocs.length === 0 ? (
            <div className="text-center py-10 px-4">
              <Layers className="w-8 h-8 mx-auto text-[#A39D92] mb-2 opacity-60" />
              <p className="text-xs font-medium text-[#5C574F] dark:text-[#A39D92]">
                No matching documents
              </p>
              <p className="text-[11px] text-[#8A847A] mt-1">
                Upload PDF, TXT, DOCX, CSV, or MD files to populate your shelf.
              </p>
            </div>
          ) : (
            filteredDocs.map((doc) => {
              const isSelected = selectedDocId === doc.id;
              const status = doc.docStatus ?? doc.status;
              return (
                <div
                  key={doc.id}
                  className={`group rounded-xl p-2.5 border transition-all ${
                    isSelected
                      ? 'bg-[#FAF9F6] dark:bg-[#282623] border-[#D97757]/60 shadow-2xs'
                      : 'bg-[#FAF9F6]/70 dark:bg-[#171615]/60 border-[#E4DFD3] dark:border-[#2E2C29] hover:border-[#C9C1B2] dark:hover:border-[#423E39]'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedDocId(doc.id)}
                      className="mt-0.5 text-[#6B665E] dark:text-[#9C968C] hover:text-[#D97757] cursor-pointer"
                      title={
                        isSelected
                          ? 'Unselect document (search all)'
                          : 'Scope chat to this single document'
                      }
                    >
                      {isSelected ? (
                        <CheckCircle2 className="w-4 h-4 text-[#D97757]" />
                      ) : (
                        <Circle className="w-4 h-4" />
                      )}
                    </button>

                    <div
                      onClick={() => handleInspect(doc)}
                      className="flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-[#D97757] shrink-0" />
                        <p className="text-xs font-medium text-[#1F1E1C] dark:text-[#ECEAE4] truncate">
                          {doc.fileName}
                        </p>
                      </div>

                      <div className="mt-1.5 flex items-center justify-between gap-1">
                        <StatusBadge status={status} />
                        <span className="text-[10px] font-mono text-[#7C766D] dark:text-[#8E887E]">
                          {doc.chunkCount ?? 0} chunks · {formatFileSize(doc.fileSize)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-2 pt-1.5 border-t border-[#EAE6DC] dark:border-[#2B2926] flex items-center justify-end gap-1 opacity-80 group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => handleInspect(doc)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded-md text-[#5C574F] dark:text-[#B5AFA5] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                      title="Inspect metadata & details"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Inspect</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(doc)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded-md text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      title="DELETE /api/v1/documents/{id}"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              );
            })
          )
        ) : isLoadingConversations && conversations.length === 0 ? (
          <div className="text-center py-10 px-4 text-[#7C766D]">
            <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#D97757]" />
            <p className="text-xs">Loading conversations...</p>
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="text-center py-10 px-4">
            <MessageSquare className="w-8 h-8 mx-auto text-[#A39D92] mb-2 opacity-60" />
            <p className="text-xs font-medium text-[#5C574F] dark:text-[#A39D92]">
              No previous conversations
            </p>
            <p className="text-[11px] text-[#8A847A] mt-1">
              Start a chat and it will be saved here automatically.
            </p>
          </div>
        ) : (
          filteredConversations.map((conv) => {
            const isActive = activeConversationId === conv.id;
            const timeLabel = formatRelativeTime(conv.updatedAt || conv.createdAt);

            return (
              <div
                key={conv.id}
                onClick={() => handleOpenConversation(conv.id)}
                className={`group rounded-xl p-2.5 border transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#FAF9F6] dark:bg-[#282623] border-[#D97757]/60 shadow-2xs'
                    : 'bg-[#FAF9F6]/70 dark:bg-[#171615]/60 border-[#E4DFD3] dark:border-[#2E2C29] hover:border-[#C9C1B2] dark:hover:border-[#423E39]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    <MessageSquare
                      className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                        isActive ? 'text-[#D97757]' : 'text-[#8A847A]'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#1F1E1C] dark:text-[#ECEAE4] truncate">
                        {conv.title || 'New Conversation'}
                      </p>
                      {timeLabel && (
                        <p className="mt-0.5 text-[10px] font-mono text-[#7C766D] dark:text-[#8E887E]">
                          {timeLabel}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteConversation(conv.id);
                    }}
                    title="Delete conversation"
                    className="p-1 rounded-md text-[#8A847A] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 opacity-70 group-hover:opacity-100 transition-opacity cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* User Account Badge & Logout */}
      <div className="px-4 py-2.5 border-t border-[#E4DFD3] dark:border-[#2E2C29] bg-[#FAF9F6]/60 dark:bg-[#1B1A18] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-full bg-[#D97757]/15 text-[#D97757] flex items-center justify-center shrink-0">
            <UserIcon className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <p className="text-xs font-medium text-[#1F1E1C] dark:text-[#ECEAE4] truncate">
                {user?.username || 'Signed in'}
              </p>
              {user?.role && (() => {
                const normalizedRole = String(user.role).replace(/^ROLE_/i, '').toUpperCase();
                const isAdmin = normalizedRole === 'ADMIN';
                return (
                  <span
                    title={`Account type: ${normalizedRole}`}
                    className={`text-[9px] font-mono font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0 leading-none ${
                      isAdmin
                        ? 'bg-[#D97757]/15 text-[#B44D2D] border-[#D97757]/30 dark:text-[#F0987B] dark:border-[#D97757]/35'
                        : 'bg-[#EAE6DC] text-[#5C574F] border-[#DCD6C8] dark:bg-[#2A2825] dark:text-[#B5AFA5] dark:border-[#3A3732]'
                    }`}
                  >
                    {normalizedRole}
                  </span>
                );
              })()}
            </div>
            {user?.email && (
              <p className="text-[10px] text-[#7C766D] dark:text-[#8E887E] truncate">
                {user.email}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          title="Sign out"
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-[#5C574F] dark:text-[#B5AFA5] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Logout</span>
        </button>
      </div>

      {/* Backend Connection Footer */}
      <div className="px-4 py-2 border-t border-[#E4DFD3] dark:border-[#2E2C29] bg-[#EFECE4]/70 dark:bg-[#191816] flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-1.5 text-[#5C574F] dark:text-[#9C968C]">
          <span
            className={`w-2 h-2 rounded-full ${
              backendConnected ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
          />
          <span>
            {backendConnected ? 'Spring Boot :8090' : 'Backend :8090 offline'}
          </span>
        </div>
        <span className="font-mono text-[10px] text-[#8A847A]">v1 API</span>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block h-full shrink-0">{sidebarBody}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{sidebarBody}</div>
        </div>
      )}
    </>
  );
}
