import React from 'react';
import {
  X,
  FileText,
  Hash,
  Layers,
  Calendar,
  HardDrive,
  Sparkles,
  Trash2,
  MessageSquarePlus,
  Ruler,
  Database,
} from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatFileSize } from '../services/formatters';
import { useChatStore } from '../store/useChatStore';
import { useDocumentStore } from '../store/useDocumentStore';

function pickFirst(obj, keys) {
  if (!obj || typeof obj !== 'object') return undefined;
  for (const key of keys) {
    if (obj[key] !== undefined && obj[key] !== null && obj[key] !== '') {
      return obj[key];
    }
  }
  return undefined;
}

export default function CitationPanel() {
  const isOpen = useChatStore((s) => s.isCitationPanelOpen);
  const activeCitation = useChatStore((s) => s.activeCitation);
  const closeCitationPanel = useChatStore((s) => s.closeCitationPanel);
  const sendMessage = useChatStore((s) => s.sendMessage);

  const inspectedDocument = useDocumentStore((s) => s.inspectedDocument);
  const deleteDocument = useDocumentStore((s) => s.deleteDocument);
  const setSelectedDocId = useDocumentStore((s) => s.setSelectedDocId);

  if (!isOpen || (!inspectedDocument && !activeCitation)) return null;

  const doc = inspectedDocument;
  const citation = activeCitation;
  const onClose = closeCitationPanel;

  const handleDeleteDocument = async (targetDoc) => {
    const ok = await deleteDocument(targetDoc);
    if (ok) {
      closeCitationPanel();
    }
  };

  const handleAskAboutDocument = (targetDoc) => {
    setSelectedDocId(targetDoc.id, { toggle: false });
    sendMessage(
      `Summarize the key concepts and important details in "${targetDoc.fileName}".`,
      { documentId: targetDoc.id }
    );
    closeCitationPanel();
  };
  const meta = citation?.metadata && typeof citation.metadata === 'object' ? citation.metadata : {};

  const title = doc
    ? doc.fileName
    : pickFirst(citation, ['fileName', 'documentName']) ||
      pickFirst(meta, ['fileName', 'FileName', 'source', 'Source']) ||
      'Source Citation';

  const statusValue = doc?.docStatus ?? doc?.status;
  const pageValue = doc?.totalPages ?? doc?.pageCount ?? 1;
  const uploadedValue = doc?.createdAt ?? doc?.uploadedAt;
  const updatedValue = doc?.updatedAt;
  const snippetText = citation?.snippet ?? citation?.content;

  // Similarity & Distance resolution
  const rawScore =
    typeof citation?.similarityScore === 'number'
      ? citation.similarityScore
      : typeof pickFirst(meta, ['similarityScore', 'score']) === 'number'
        ? pickFirst(meta, ['similarityScore', 'score'])
        : null;

  const normalizedScore =
    rawScore !== null ? (rawScore > 1 ? rawScore / 100 : rawScore) : null;

  const rawDistance =
    typeof citation?.distance === 'number'
      ? citation.distance
      : typeof pickFirst(meta, ['distance', 'Distance']) === 'number'
        ? pickFirst(meta, ['distance', 'Distance'])
        : normalizedScore !== null
          ? Math.max(0, 1 - normalizedScore)
          : null;

  const formattedDistance =
    rawDistance !== null ? Number(rawDistance).toFixed(7).replace(/\.?0+$/, '') || '0' : 'N/A';

  // Unique metadata fields for citation view
  const chunkIndexVal =
    pickFirst(citation, ['chunkIndex']) ??
    pickFirst(meta, ['chunkIndex', 'ChunkIndex', 'chunk_index']) ??
    0;

  const fileNameVal =
    pickFirst(citation, ['fileName', 'documentName']) ??
    pickFirst(meta, ['fileName', 'FileName', 'file_name', 'source', 'Source']) ??
    'N/A';

  const documentIdVal =
    pickFirst(citation, ['documentId']) ??
    pickFirst(meta, ['documentId', 'DocumentId', 'document_id']) ??
    'N/A';

  const parentDocumentIdVal =
    pickFirst(citation, ['parentDocumentId', 'parent_document_id']) ??
    pickFirst(meta, ['parentDocumentId', 'Parent Document Id', 'parent_document_id']) ??
    'N/A';

  const contentTypeVal =
    pickFirst(citation, ['contentType', 'content_type']) ??
    pickFirst(meta, ['contentType', 'ContentType', 'content_type']) ??
    'N/A';

  const totalChunksVal =
    pickFirst(citation, ['totalChunks', 'total_chunks']) ??
    pickFirst(meta, ['totalChunks', 'Total Chunks', 'total_chunks']) ??
    'N/A';

  const citationPageVal =
    pickFirst(citation, ['pageNumber', 'page_number']) ??
    pickFirst(meta, ['pageNumber', 'page_number']) ??
    1;

  const metadataTiles = [
    { label: 'Chunk Index', value: String(chunkIndexVal), mono: true },
    { label: 'FileName', value: String(fileNameVal), mono: true },
    { label: 'Distance', value: String(formattedDistance), mono: true },
    { label: 'DocumentId', value: String(documentIdVal), mono: true },
    { label: 'Parent Document Id', value: String(parentDocumentIdVal), mono: true },
    { label: 'ContentType', value: String(contentTypeVal), mono: true },
    { label: 'Total Chunks', value: String(totalChunksVal), mono: true },
  ];

  return (
    <aside className="fixed inset-y-0 right-0 z-40 w-full sm:w-[440px] bg-[#F4F2EC] dark:bg-[#1F1E1C] border-l border-[#E4DFD3] dark:border-[#2E2C29] shadow-2xl flex flex-col">
      {/* Header */}
      <div className="px-5 py-4 border-b border-[#E4DFD3] dark:border-[#2E2C29] flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#D97757]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{doc ? 'Document Metadata' : 'Citation Source Inspector'}</span>
          </div>
          <h3 className="mt-1 font-serif text-base font-semibold text-[#1F1E1C] dark:text-[#F4F2EC] truncate">
            {title}
          </h3>
          {doc && (
            <div className="mt-1.5 flex items-center gap-2">
              <StatusBadge status={statusValue} />
              <span className="text-[11px] font-mono text-[#7C766D] dark:text-[#8E887E] truncate">
                ID: {doc.id}
              </span>
            </div>
          )}
          {!doc && documentIdVal !== 'N/A' && (
            <p
              className="mt-1 text-[11px] font-mono text-[#7C766D] dark:text-[#8E887E] truncate"
              title={String(documentIdVal)}
            >
              Doc ID: {documentIdVal}
            </p>
          )}
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-[#6B665E] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
          aria-label="Close inspector"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Top Summary Grid */}
      <div className="px-5 py-3.5 border-b border-[#E4DFD3] dark:border-[#2E2C29] grid grid-cols-2 gap-2.5 bg-[#FAF9F6]/60 dark:bg-[#171615]/60">
        {doc ? (
          <>
            <div className="p-2.5 rounded-xl bg-[#F4F2EC] dark:bg-[#1F1E1C] border border-[#E4DFD3] dark:border-[#2E2C29]">
              <div className="flex items-center gap-1.5 text-[11px] text-[#7C766D]">
                <HardDrive className="w-3 h-3" />
                <span>File Size</span>
              </div>
              <p className="mt-0.5 text-xs font-semibold text-[#1F1E1C] dark:text-[#ECEAE4]">
                {formatFileSize(doc.fileSize ?? doc.size)}
              </p>
            </div>

            <div className="p-2.5 rounded-xl bg-[#F4F2EC] dark:bg-[#1F1E1C] border border-[#E4DFD3] dark:border-[#2E2C29]">
              <div className="flex items-center gap-1.5 text-[11px] text-[#7C766D]">
                <Layers className="w-3 h-3" />
                <span>Vector Chunks</span>
              </div>
              <p className="mt-0.5 text-xs font-semibold text-[#1F1E1C] dark:text-[#ECEAE4]">
                {doc.chunkCount ?? 0} Chunks
              </p>
            </div>

            <div className="p-2.5 rounded-xl bg-[#F4F2EC] dark:bg-[#1F1E1C] border border-[#E4DFD3] dark:border-[#2E2C29]">
              <div className="flex items-center gap-1.5 text-[11px] text-[#7C766D]">
                <FileText className="w-3 h-3" />
                <span>Pages</span>
              </div>
              <p className="mt-0.5 text-xs font-semibold text-[#1F1E1C] dark:text-[#ECEAE4]">
                {pageValue} Page(s)
              </p>
            </div>

            <div className="p-2.5 rounded-xl bg-[#F4F2EC] dark:bg-[#1F1E1C] border border-[#E4DFD3] dark:border-[#2E2C29]">
              <div className="flex items-center gap-1.5 text-[11px] text-[#7C766D]">
                <Calendar className="w-3 h-3" />
                <span>Uploaded</span>
              </div>
              <p className="mt-0.5 text-xs font-semibold text-[#1F1E1C] dark:text-[#ECEAE4]">
                {uploadedValue
                  ? new Date(uploadedValue).toLocaleDateString()
                  : 'N/A'}
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="p-2.5 rounded-xl bg-[#F4F2EC] dark:bg-[#1F1E1C] border border-[#E4DFD3] dark:border-[#2E2C29]">
              <div className="flex items-center gap-1.5 text-[11px] text-[#7C766D]">
                <Hash className="w-3 h-3" />
                <span>Chunk Index</span>
              </div>
              <p className="mt-0.5 text-xs font-semibold text-[#1F1E1C] dark:text-[#ECEAE4]">
                Chunk #{chunkIndexVal}
              </p>
            </div>

            <div className="p-2.5 rounded-xl bg-[#F4F2EC] dark:bg-[#1F1E1C] border border-[#E4DFD3] dark:border-[#2E2C29]">
              <div className="flex items-center gap-1.5 text-[11px] text-[#7C766D]">
                <Sparkles className="w-3 h-3" />
                <span>Similarity Score</span>
              </div>
              <p className="mt-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {normalizedScore !== null
                  ? `${(normalizedScore * 100).toFixed(1)}%`
                  : 'Grounded'}
              </p>
            </div>

            <div className="p-2.5 rounded-xl bg-[#F4F2EC] dark:bg-[#1F1E1C] border border-[#E4DFD3] dark:border-[#2E2C29]">
              <div className="flex items-center gap-1.5 text-[11px] text-[#7C766D]">
                <Ruler className="w-3 h-3" />
                <span>Distance</span>
              </div>
              <p className="mt-0.5 text-xs font-semibold font-mono text-[#1F1E1C] dark:text-[#ECEAE4]">
                {formattedDistance}
              </p>
            </div>

            <div className="p-2.5 rounded-xl bg-[#F4F2EC] dark:bg-[#1F1E1C] border border-[#E4DFD3] dark:border-[#2E2C29]">
              <div className="flex items-center gap-1.5 text-[11px] text-[#7C766D]">
                <FileText className="w-3 h-3" />
                <span>Page</span>
              </div>
              <p className="mt-0.5 text-xs font-semibold font-mono text-[#1F1E1C] dark:text-[#ECEAE4]">
                Page {citationPageVal}
              </p>
            </div>
          </>
        )}
      </div>

      {/* Details / Metadata / Snippet Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {doc ? (
          <>
            <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[#7C766D] dark:text-[#8E887E]">
              <span>Indexing & File Details</span>
              <span>{statusValue || 'READY'}</span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FAF9F6] dark:bg-[#171615] border border-[#E4DFD3] dark:border-[#2E2C29] space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono text-[#D97757]">
                <span>Content Type</span>
                <span className="text-[#7C766D] dark:text-[#8E887E] truncate max-w-[190px]">
                  {doc.contentType || 'N/A'}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-[#D97757]">
                <span>Last Updated</span>
                <span className="text-[#7C766D] dark:text-[#8E887E]">
                  {updatedValue ? new Date(updatedValue).toLocaleString() : 'N/A'}
                </span>
              </div>
              {doc.errorMessage && (
                <p className="text-xs font-mono leading-relaxed text-rose-600 dark:text-rose-400 whitespace-pre-wrap">
                  {doc.errorMessage}
                </p>
              )}
              {!doc.errorMessage && (
                <p className="text-xs font-mono leading-relaxed text-[#2E2B27] dark:text-[#D5D0C5] whitespace-pre-wrap">
                  Use chat or similarity search to query indexed sections from this document.
                </p>
              )}
            </div>
          </>
        ) : (
          <>
            {/* Metadata Grid */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#7C766D] dark:text-[#8E887E]">
                <Database className="w-3 h-3" />
                <span>Metadata</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {metadataTiles.map((tile) => (
                  <div
                    key={tile.label}
                    className="px-3 py-2 rounded-lg bg-[#FAF9F6] dark:bg-[#171615] border border-[#E4DFD3] dark:border-[#2E2C29] min-w-0"
                  >
                    <p className="text-[10px] font-mono text-[#7C766D] dark:text-[#8E887E]">
                      {tile.label}
                    </p>
                    <p
                      className={`mt-0.5 text-xs font-medium text-[#1F1E1C] dark:text-[#ECEAE4] break-all ${
                        tile.mono ? 'font-mono' : ''
                      }`}
                      title={tile.value}
                    >
                      {tile.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Matched Snippet */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[#7C766D] dark:text-[#8E887E]">
                <span>Matched Snippet</span>
                <span>Page {citationPageVal}</span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAF9F6] dark:bg-[#171615] border border-[#E4DFD3] dark:border-[#2E2C29] space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono text-[#D97757]">
                  <span>Chunk #{chunkIndexVal}</span>
                  <span className="text-[#7C766D] dark:text-[#8E887E]">
                    Page {citationPageVal}
                  </span>
                </div>
                <p className="text-xs font-mono leading-relaxed text-[#2E2B27] dark:text-[#D5D0C5] whitespace-pre-wrap">
                  {snippetText || 'No snippet text available.'}
                </p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Footer Actions when inspecting a document */}
      {doc && (
        <div className="px-5 py-3.5 border-t border-[#E4DFD3] dark:border-[#2E2C29] bg-[#EFECE4]/70 dark:bg-[#191816] flex items-center justify-between gap-2">
          <button
            onClick={() => handleDeleteDocument(doc)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>

          <button
            onClick={() => handleAskAboutDocument(doc)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-[#D97757] hover:bg-[#C26142] text-white transition-colors cursor-pointer"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>Chat with File</span>
          </button>
        </div>
      )}
    </aside>
  );
}