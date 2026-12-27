import React, { useState } from "react";
import {
  X,
  Search,
  Sparkles,
  FileText,
  ArrowUpRight,
  Loader2,
} from "lucide-react";
import { searchSimilarity } from "../services/searchService";
import { useDocumentStore } from "../store/useDocumentStore";
import { useChatStore } from "../store/useChatStore";

const SEARCH_TYPES = [
  { id: "ALL", label: "All Matches" },
  { id: "CLAUSE", label: "Clauses" },
  { id: "CONCEPT", label: "Concepts" },
  { id: "FACT", label: "Facts" },
];

export default function SearchModal({ isOpen, onClose }) {
  const [query, setQuery] = useState("");
  const [searchType, setSearchType] = useState("ALL");
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const documents = useDocumentStore((s) => s.documents);
  const selectedDocId = useDocumentStore((s) => s.selectedDocId);
  const openCitation = useChatStore((s) => s.openCitation);

  if (!isOpen) return null;

  const selectedDoc = documents.find((d) => d.id === selectedDocId) || null;

  const handleSearch = async (e) => {
    e?.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    setIsSearching(true);
    setHasSearched(true);
    setErrorMsg("");

    try {
      const data = await searchSimilarity({
        query: trimmed,
        documentId: selectedDocId || null,
      });

      const matches = Array.isArray(data?.matches) ? data.matches : [];
      setResults(matches);
    } catch (err) {
      setResults([]);
      if (err?.status !== 401) {
        setErrorMsg(err?.message || "Failed to search vector embeddings.");
      }
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-14 p-4">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-2xl rounded-2xl bg-[#FAF9F6] dark:bg-[#1F1E1C] border border-[#DCD6C8] dark:border-[#34312D] shadow-2xl overflow-hidden">
        {/* Top Bar */}
        <div className="px-5 py-3.5 border-b border-[#E4DFD3] dark:border-[#2E2C29] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#D97757]" />
            <h2 className="font-serif text-base font-semibold text-[#1F1E1C] dark:text-[#F4F2EC]">
              Semantic Clause, Concept & Fact Search
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6B665E] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Input & Filter Pills */}
        <div className="p-5 space-y-3 border-b border-[#E4DFD3] dark:border-[#2E2C29] bg-[#F4F2EC]/50 dark:bg-[#171615]/50">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8A847A]" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search termination clauses, architectural concepts, or specific metrics..."
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#1F1E1C] border border-[#DCD6C8] dark:border-[#383531] text-[#1F1E1C] dark:text-[#ECEAE4] placeholder-[#8A847A] focus:outline-none focus:border-[#D97757]"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching || !query.trim()}
              className="px-4 py-2.5 rounded-xl bg-[#D97757] hover:bg-[#C26142] text-white text-sm font-medium disabled:opacity-40 transition-colors cursor-pointer"
            >
              {isSearching ? "Searching..." : "Search"}
            </button>
          </form>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] text-[#7C766D] dark:text-[#8E887E] mr-1">
                Filter by:
              </span>
              {SEARCH_TYPES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSearchType(t.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    searchType === t.id
                      ? "bg-[#D97757] text-white"
                      : "bg-[#EAE6DC]/70 dark:bg-[#2A2825] text-[#5C574F] dark:text-[#B5AFA5] hover:bg-[#E0DBD0]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#EAE6DC]/80 dark:bg-[#2A2825] text-[#5C574F] dark:text-[#B5AFA5] truncate max-w-[200px]">
              {selectedDoc ? `Scope: ${selectedDoc.fileName}` : "Scope: All documents"}
            </span>
          </div>
        </div>

        {/* Results */}
        <div className="max-h-96 overflow-y-auto p-5 space-y-3">
          {isSearching ? (
            <div className="py-12 text-center text-[#6B665E]">
              <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#D97757]" />
              <p className="text-xs">Querying vector embeddings...</p>
            </div>
          ) : errorMsg ? (
            <div className="py-12 text-center text-xs text-red-600 dark:text-red-400">
              {errorMsg}
            </div>
          ) : !hasSearched ? (
            <div className="py-12 text-center">
              <p className="text-sm text-[#5C574F] dark:text-[#A39D92]">
                Enter a clause, concept, or factual query above to inspect
                matching chunks.
              </p>
              <p className="text-[11px] font-mono text-[#8A847A] mt-1">
                Endpoint: POST /api/v1/chats/search/similarity
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#7C766D]">
              No matching vector chunks found for "{query}".
            </div>
          ) : (
            results.map((item, idx) => {
              const docName =
                item.fileName || item.documentName || "Unknown Document";
              const snippetText = item.snippet || item.content || "";
              const hasScore = typeof item.similarityScore === "number";
              const normalizedScore = hasScore
                ? item.similarityScore > 1
                  ? item.similarityScore / 100
                  : item.similarityScore
                : null;
              const scorePct =
                normalizedScore !== null
                  ? `${(normalizedScore * 100).toFixed(1)}% match`
                  : null;
              const distance =
                normalizedScore !== null
                  ? Math.max(0, 1 - normalizedScore).toFixed(3)
                  : null;
              const badgeLabel =
                item.category || (searchType !== "ALL" ? searchType : "CHUNK");

              return (
                <div
                  key={
                    item.id ||
                    `${item.documentId || "doc"}-${item.chunkIndex ?? idx}`
                  }
                  onClick={() => {
                    openCitation({
                      ...item,
                      documentId: item.documentId,
                      fileName: docName,
                      documentName: docName,
                      chunkIndex: item.chunkIndex,
                      pageNumber: item.pageNumber,
                      similarityScore: item.similarityScore,
                      distance: distance !== null ? Number(distance) : null,
                      snippet: snippetText,
                      content: snippetText,
                    });
                    onClose();
                  }}
                  className="group p-4 rounded-xl bg-[#F4F2EC] dark:bg-[#171615] border border-[#E4DFD3] dark:border-[#2E2C29] hover:border-[#D97757] transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-2 py-0.5 text-[10px] font-mono font-semibold rounded bg-[#D97757]/15 text-[#B44D2D] dark:text-[#F0987B]">
                        {badgeLabel}
                      </span>
                      <FileText className="w-3.5 h-3.5 text-[#6B665E] shrink-0" />
                      <span className="text-xs font-medium text-[#1F1E1C] dark:text-[#ECEAE4] truncate">
                        {docName}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {scorePct && (
                        <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                          {scorePct}
                        </span>
                      )}
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#8A847A] group-hover:text-[#D97757]" />
                    </div>
                  </div>

                  {snippetText && (
                    <p className="text-xs leading-relaxed text-[#3F3B35] dark:text-[#CFCAC0]">
                      {snippetText}
                    </p>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] font-mono text-[#8A847A]">
                    <span>Chunk #{item.chunkIndex ?? 0}</span>
                    <span>Page {item.pageNumber ?? 1}</span>
                    {distance !== null && <span>Dist: {distance}</span>}
                    {item.documentId && (
                      <span
                        className="truncate max-w-[210px]"
                        title={item.documentId}
                      >
                        ID: {item.documentId}
                      </span>
                    )}
                    {item.tokenCount != null && (
                      <span>{item.tokenCount} tokens</span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
