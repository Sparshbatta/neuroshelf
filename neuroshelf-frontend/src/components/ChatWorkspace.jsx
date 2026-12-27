import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Send,
  Square,
  Search,
  Sun,
  Moon,
  Menu,
  Sparkles,
  FileText,
  BookOpen,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Clock,
  Radio,
  Zap,
  Loader2,
} from 'lucide-react';
import { PROMPT_TEMPLATES } from '../data/mockData';
import { useChatStore } from '../store/useChatStore';
import { useDocumentStore } from '../store/useDocumentStore';

const MARKDOWN_COMPONENTS = {
  p: ({ children }) => (
    <p className="mb-2.5 last:mb-0 leading-relaxed">{children}</p>
  ),
  ul: ({ children }) => (
    <ul className="list-disc pl-5 space-y-1.5 my-2">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal pl-5 space-y-1.5 my-2">{children}</ol>
  ),
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  code: ({ node, className, children, ...props }) => {
    const rawText = String(children ?? '');
    const isFencedBlock =
      Boolean(className && /language-/.test(className)) ||
      rawText.includes('\n');

    if (!isFencedBlock) {
      return (
        <code
          className="px-1.5 py-0.5 mx-0.5 rounded-md bg-[#EAE6DC] dark:bg-[#2A2825] text-[#B44D2D] dark:text-[#F0987B] font-mono text-[0.85em]"
          {...props}
        >
          {children}
        </code>
      );
    }

    return (
      <code
        className={`block p-3 rounded-xl bg-[#EAE6DC] dark:bg-[#2A2825] font-mono text-xs overflow-x-auto my-2 ${className || ''}`}
        {...props}
      >
        {children}
      </code>
    );
  },
};

function AssistantSourcesAndMeta({ msg, onSelectCitation }) {
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [expandedIndex, setExpandedIndex] = useState(null);

  const citations = Array.isArray(msg.citations) ? msg.citations : [];
  const hasCitations = citations.length > 0;
  const hasTiming = typeof msg.responseTimeMs === 'number';

  if (!hasCitations && !hasTiming) return null;

  return (
    <div className="pt-2 border-t border-[#E4DFD3] dark:border-[#2E2C29] space-y-2.5">
      {hasCitations && (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setSourcesOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D97757] hover:text-[#C26142] transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>
              {citations.length} {citations.length === 1 ? 'source' : 'sources'}
            </span>
            {sourcesOpen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          {sourcesOpen && (
            <div className="space-y-2">
              {citations.map((cit, idx) => {
                const sourceName =
                  cit.fileName || cit.documentName || 'Unknown Document';
                const pct =
                  typeof cit.similarityScore === 'number'
                    ? `${Math.round(cit.similarityScore * 100)}%`
                    : null;
                const isExpanded = expandedIndex === idx;
                const snippetText = cit.snippet || cit.content;

                return (
                  <div
                    key={
                      cit.id ||
                      `${cit.documentId || 'doc'}-${cit.chunkIndex ?? idx}`
                    }
                    className="rounded-xl bg-[#F4F2EC] dark:bg-[#1F1E1C] border border-[#DCD6C8] dark:border-[#34312D] overflow-hidden"
                  >
                    <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                      <button
                        type="button"
                        onClick={() => onSelectCitation?.(cit)}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left hover:opacity-85 transition-opacity cursor-pointer"
                      >
                        <span className="w-5 h-5 rounded-md bg-[#D97757]/15 text-[#D97757] font-mono text-[11px] font-semibold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-mono text-xs text-[#2E2B27] dark:text-[#DCD7CD] truncate">
                          {sourceName}
                        </span>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        {pct && (
                          <span className="font-mono text-xs font-medium text-[#D97757]">
                            {pct}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedIndex(isExpanded ? null : idx)
                          }
                          aria-label={
                            isExpanded
                              ? 'Collapse source details'
                              : 'Expand source details'
                          }
                          className="p-0.5 rounded text-[#7C766D] dark:text-[#8E887E] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="px-3 pb-2.5 pt-1.5 border-t border-[#E4DFD3] dark:border-[#2E2C29] bg-[#FAF9F6]/70 dark:bg-[#171615]/60 space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] font-mono text-[#7C766D] dark:text-[#8E887E]">
                          <span>
                            Chunk #{cit.chunkIndex ?? 0} · Page{' '}
                            {cit.pageNumber ?? 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => onSelectCitation?.(cit)}
                            className="text-[#D97757] hover:underline cursor-pointer"
                          >
                            Inspect in panel
                          </button>
                        </div>
                        {snippetText && (
                          <p className="text-xs font-mono leading-relaxed text-[#2E2B27] dark:text-[#D5D0C5] whitespace-pre-wrap">
                            {snippetText}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {hasTiming && (
        <div className="flex items-center gap-2 text-xs font-mono text-[#7C766D] dark:text-[#8E887E]">
          <Clock className="w-3.5 h-3.5" />
          <span>{msg.responseTimeMs}ms</span>
          {msg.mode && (
            <span className="uppercase text-[10px] px-1.5 py-0.5 rounded bg-[#EAE6DC] dark:bg-[#252320]">
              {msg.mode}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export default function ChatWorkspace({
  onOpenSearchModal,
  darkMode,
  onToggleDarkMode,
  onOpenMobileSidebar,
}) {
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);

  const messages = useChatStore((s) => s.messages);
  const isStreaming = useChatStore((s) => s.isStreaming);
  const isLoadingMessages = useChatStore((s) => s.isLoadingMessages);
  const useStreamingMode = useChatStore((s) => s.useStreamingMode);
  const setUseStreamingMode = useChatStore((s) => s.setUseStreamingMode);
  const sendMessage = useChatStore((s) => s.sendMessage);
  const stopStreaming = useChatStore((s) => s.stopStreaming);
  const resetConversation = useChatStore((s) => s.resetConversation);
  const openCitation = useChatStore((s) => s.openCitation);

  const documents = useDocumentStore((s) => s.documents);
  const selectedDocId = useDocumentStore((s) => s.selectedDocId);

  const selectedDoc = documents.find((d) => d.id === selectedDocId) || null;
  const totalDocCount = documents.length;
  const chatMode = useStreamingMode ? 'stream' : 'query';

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!input.trim() || isStreaming) return;
    sendMessage(input.trim());
    setInput('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full min-w-0 bg-[#FAF9F6] dark:bg-[#171615]">
      {/* Top Navbar */}
      <header className="h-14 px-4 sm:px-6 border-b border-[#E4DFD3] dark:border-[#2E2C29] flex items-center justify-between gap-3 shrink-0 bg-[#FAF9F6]/90 dark:bg-[#171615]/90 backdrop-blur-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={onOpenMobileSidebar}
            className="lg:hidden p-2 rounded-lg text-[#5C574F] dark:text-[#B5AFA5] hover:bg-black/5 dark:hover:bg-white/5"
            aria-label="Open documents drawer"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#F4F2EC] dark:bg-[#23211E] border border-[#E4DFD3] dark:border-[#322F2B] text-xs">
            <span className="w-2 h-2 rounded-full bg-[#D97757]" />
            <span className="font-medium text-[#3F3B35] dark:text-[#DCD7CD] truncate">
              {selectedDoc
                ? `Context: ${selectedDoc.fileName}`
                : `Context: All Shelf Documents (${totalDocCount})`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Stream vs Query Mode Switcher */}
          <div
            role="group"
            aria-label="Response delivery mode"
            className="inline-flex items-center rounded-xl p-0.5 bg-[#F4F2EC] dark:bg-[#23211E] border border-[#DCD6C8] dark:border-[#34312D] text-xs"
          >
            <button
              type="button"
              disabled={isStreaming}
              onClick={() => setUseStreamingMode(true)}
              title="Stream response token by token"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[10px] font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                chatMode === 'stream'
                  ? 'bg-[#D97757] text-white shadow-2xs'
                  : 'text-[#5C574F] dark:text-[#B5AFA5] hover:text-[#1F1E1C] dark:hover:text-[#ECEAE4]'
              }`}
            >
              <Radio className="w-3 h-3" />
              <span>Stream</span>
            </button>

            <button
              type="button"
              disabled={isStreaming}
              onClick={() => setUseStreamingMode(false)}
              title="Fetch full response & citations via POST /api/v1/chats/query"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[10px] font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                chatMode === 'query'
                  ? 'bg-[#D97757] text-white shadow-2xs'
                  : 'text-[#5C574F] dark:text-[#B5AFA5] hover:text-[#1F1E1C] dark:hover:text-[#ECEAE4]'
              }`}
            >
              <Zap className="w-3 h-3" />
              <span>Query API</span>
            </button>
          </div>

          <button
            onClick={onOpenSearchModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F4F2EC] dark:bg-[#23211E] hover:bg-[#EAE6DC] dark:hover:bg-[#2D2B27] border border-[#DCD6C8] dark:border-[#34312D] text-xs font-medium text-[#3F3B35] dark:text-[#E5E1D8] transition-colors cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-[#D97757]" />
            <span className="hidden sm:inline">Search Clauses & Facts</span>
            <span className="sm:hidden">Search</span>
          </button>

          {messages.length > 0 && (
            <button
              onClick={resetConversation}
              title="Reset conversation"
              className="p-2 rounded-xl text-[#6B665E] dark:text-[#9C968C] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={onToggleDarkMode}
            title={
              darkMode
                ? 'Switch to Warm Light theme'
                : 'Switch to Charcoal Dark theme'
            }
            className="p-2 rounded-xl text-[#6B665E] dark:text-[#9C968C] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            {darkMode ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      {/* Conversation Feed or Empty Welcome Screen */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        {isLoadingMessages ? (
          <div className="h-full flex flex-col items-center justify-center gap-2 text-[#7C766D] dark:text-[#8E887E]">
            <Loader2 className="w-6 h-6 animate-spin text-[#D97757]" />
            <p className="text-xs">Loading conversation history...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="max-w-3xl mx-auto pt-6 sm:pt-12 space-y-8">
            {/* Hero Intro */}
            <div className="text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#D97757]/15 text-[#D97757] flex items-center justify-center mx-auto">
                <BookOpen className="w-6 h-6" />
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#1F1E1C] dark:text-[#F4F2EC]">
                What would you like to uncover from your shelf?
              </h2>
              <p className="text-sm text-[#6B665E] dark:text-[#9C968C] max-w-xl mx-auto leading-relaxed">
                Ask questions across your indexed documents, verify specific
                contract clauses, or inspect vector chunk citations in real time.
              </p>
            </div>

            {/* Prompt Templates Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {PROMPT_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  onClick={() => sendMessage(tpl.prompt)}
                  className="text-left p-4 rounded-2xl bg-[#F4F2EC]/85 dark:bg-[#1F1E1C] hover:bg-[#EFECE4] dark:hover:bg-[#262421] border border-[#E4DFD3] dark:border-[#2E2C29] hover:border-[#D97757]/60 transition-all group cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-[#D97757]/12 text-[#B44D2D] dark:text-[#F0987B]">
                      {tpl.category}
                    </span>
                    <Sparkles className="w-3.5 h-3.5 text-[#A39D92] group-hover:text-[#D97757] transition-colors" />
                  </div>
                  <h3 className="text-sm font-semibold text-[#1F1E1C] dark:text-[#ECEAE4]">
                    {tpl.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#6B665E] dark:text-[#9C968C] leading-relaxed">
                    {tpl.description}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {msg.role === 'user' ? (
                  <div className="max-w-[82%] rounded-2xl rounded-br-sm px-4 py-3 bg-[#EAE6DC] dark:bg-[#2A2825] text-[#1F1E1C] dark:text-[#F4F2EC] text-sm leading-relaxed shadow-2xs">
                    {msg.content}
                  </div>
                ) : (
                  <div className="w-full flex items-start gap-3">
                    <div className="w-7 h-7 rounded-lg bg-[#D97757] text-white flex items-center justify-center shrink-0 mt-0.5">
                      <BookOpen className="w-3.5 h-3.5" />
                    </div>

                    <div className="flex-1 min-w-0 space-y-3">
                      <div className="markdown-body text-sm leading-relaxed text-[#1F1E1C] dark:text-[#ECEAE4]">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={MARKDOWN_COMPONENTS}
                        >
                          {msg.content || 'Thinking...'}
                        </ReactMarkdown>
                      </div>

                      <AssistantSourcesAndMeta
                        msg={msg}
                        onSelectCitation={openCitation}
                      />
                    </div>
                  </div>
                )}
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Bottom Composer */}
      <div className="px-4 sm:px-6 pb-4 pt-2 bg-[#FAF9F6] dark:bg-[#171615] shrink-0">
        <form
          onSubmit={handleSubmit}
          className="max-w-3xl mx-auto rounded-2xl bg-[#F4F2EC] dark:bg-[#1F1E1C] border border-[#DCD6C8] dark:border-[#34312D] focus-within:border-[#D97757] transition-colors shadow-xs p-2.5"
        >
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask NeuroShelf a question across your documents..."
            className="w-full resize-none bg-transparent px-2 py-1 text-sm text-[#1F1E1C] dark:text-[#ECEAE4] placeholder-[#8A847A] focus:outline-none"
          />

          <div className="flex items-center justify-between pt-1.5 px-2 border-t border-[#E4DFD3]/70 dark:border-[#2E2C29]">
            <span className="text-[11px] text-[#8A847A]">
              Mode:{' '}
              <strong className="font-mono text-[#5C574F] dark:text-[#C7C2B8]">
                {chatMode === 'stream' ? 'Stream' : 'Query API'}
              </strong>{' '}
              · Press <kbd className="font-mono">Enter</kbd> to send
            </span>

            <div className="flex items-center gap-2">
              {isStreaming && chatMode === 'stream' && (
                <button
                  type="button"
                  onClick={stopStreaming}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#DCD6C8] dark:border-[#3A3732] text-xs font-medium text-[#5C574F] dark:text-[#C7C2B8] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>Stop</span>
                </button>
              )}

              <button
                type="submit"
                disabled={!input.trim() || isStreaming}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#D97757] hover:bg-[#C26142] text-white text-xs font-medium disabled:opacity-40 transition-colors cursor-pointer"
              >
                <span>
                  {isStreaming
                    ? chatMode === 'stream'
                      ? 'Streaming...'
                      : 'Querying...'
                    : 'Send'}
                </span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}