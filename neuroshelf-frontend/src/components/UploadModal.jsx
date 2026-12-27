import React, { useState, useRef } from 'react';
import {
  X,
  UploadCloud,
  FileText,
  Trash2,
  CheckCircle2,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { documentService } from '../services/documentService';
import { useDocumentStore } from '../store/useDocumentStore';

const ACCEPTED_EXTENSIONS = ['.pdf', '.txt', '.docx', '.csv', '.md'];

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export default function UploadModal({ isOpen, onClose }) {
  const [queuedFiles, setQueuedFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadStage, setUploadStage] = useState('IDLE'); // IDLE | UPLOADING | PROCESSING | DONE | ERROR
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const fileInputRef = useRef(null);
  const addUploadedDocuments = useDocumentStore((s) => s.addUploadedDocuments);

  if (!isOpen) return null;

  const addFiles = (fileList) => {
    const incoming = Array.from(fileList).filter((file) => {
      const ext = '.' + file.name.split('.').pop().toLowerCase();
      return ACCEPTED_EXTENSIONS.includes(ext);
    });

    setQueuedFiles((prev) => {
      const existingNames = new Set(prev.map((f) => f.name + f.size));
      const unique = incoming.filter((f) => !existingNames.has(f.name + f.size));
      return [...prev, ...unique];
    });
    setUploadStage('IDLE');
    setStatusMessage('');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer?.files?.length) {
      addFiles(e.dataTransfer.files);
    }
  };

  const removeQueuedFile = (index) => {
    setQueuedFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleStartUpload = async () => {
    if (queuedFiles.length === 0) return;

    setUploadStage('UPLOADING');
    setProgress(15);
    setStatusMessage(
      queuedFiles.length === 1
        ? 'Uploading file to POST /api/v1/documents/upload...'
        : `Uploading ${queuedFiles.length} files to POST /api/v1/documents/upload-multiple...`
    );

    try {
      let result;
      if (queuedFiles.length === 1) {
        result = await documentService.uploadSingleDocument(queuedFiles[0], (event) => {
          const rawPct = event?.total > 0 ? Math.round((event.loaded*100)/event.total) : 0;
          setProgress(Math.max(20, Math.min(rawPct, 85)));
        });
      } else {
        result = await documentService.uploadMultipleDocuments(queuedFiles, (event) => {
          const rawPct = event?.total > 0 ? Math.round((event.loaded*100)/event.total) : 0;
          setProgress(Math.max(20, Math.min(rawPct, 85)));
        });
      }

      setUploadStage('PROCESSING');
      setProgress(95);
      setStatusMessage('Chunking text and generating vector embeddings...');
      await new Promise((r) => setTimeout(r, 450));

      setUploadStage('DONE');
      setProgress(100);
      setStatusMessage('Documents indexed and added to your NeuroShelf.');

      const normalizedDocs = Array.isArray(result)
        ? result
        : result?.documents || (result?.id ? [result] : null);

      addUploadedDocuments(normalizedDocs);
      setTimeout(() => {
        setQueuedFiles([]);
        setUploadStage('IDLE');
        setProgress(0);
        onClose();
      }, 700);
    } catch (err) {
      if (err?.status === 401) {
        setQueuedFiles([]);
        setUploadStage('IDLE');
        setProgress(0);
        onClose();
        return;
      }
      setUploadStage('ERROR');
      setProgress(0);
      setStatusMessage(err?.message || 'Upload failed. Please verify the backend and try again.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-xs"
        onClick={uploadStage === 'UPLOADING' ? undefined : onClose}
      />

      <div className="relative z-10 w-full max-w-lg rounded-2xl bg-[#FAF9F6] dark:bg-[#1F1E1C] border border-[#DCD6C8] dark:border-[#34312D] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E4DFD3] dark:border-[#2E2C29] flex items-center justify-between">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#1F1E1C] dark:text-[#F4F2EC]">
              Add to NeuroShelf
            </h2>
            <p className="text-xs text-[#6B665E] dark:text-[#9C968C]">
              Upload single or multiple documents for vector chunking & indexing
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={uploadStage === 'UPLOADING'}
            className="p-1.5 rounded-lg text-[#6B665E] hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-40 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {/* Drag & Drop Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`rounded-xl border-2 border-dashed p-7 text-center transition-all cursor-pointer ${
              isDragging
                ? 'border-[#D97757] bg-[#D97757]/10'
                : 'border-[#D3CCB9] dark:border-[#3A3732] bg-[#F4F2EC]/70 dark:bg-[#171615]/70 hover:border-[#D97757]/70'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.txt,.docx,.csv,.md"
              className="hidden"
              onChange={(e) => addFiles(e.target.files)}
            />
            <div className="w-11 h-11 rounded-full bg-[#D97757]/15 text-[#D97757] flex items-center justify-center mx-auto mb-3">
              <UploadCloud className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-[#1F1E1C] dark:text-[#ECEAE4]">
              Drop documents here, or <span className="text-[#D97757] underline">browse files</span>
            </p>
            <p className="text-xs text-[#7C766D] dark:text-[#8E887E] mt-1">
              Supports PDF, TXT, DOCX, CSV, and Markdown (.md)
            </p>
          </div>

          {/* Queued File List */}
          {queuedFiles.length > 0 && (
            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              <div className="flex items-center justify-between text-xs text-[#6B665E] dark:text-[#9C968C]">
                <span>Selected Files ({queuedFiles.length})</span>
                <span className="font-mono text-[11px]">
                  {queuedFiles.length === 1 ? 'POST /upload' : 'POST /upload-multiple'}
                </span>
              </div>

              {queuedFiles.map((file, idx) => (
                <div
                  key={`${file.name}-${idx}`}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#F4F2EC] dark:bg-[#171615] border border-[#E4DFD3] dark:border-[#2E2C29]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-[#D97757] shrink-0" />
                    <span className="text-xs font-medium text-[#1F1E1C] dark:text-[#ECEAE4] truncate">
                      {file.name}
                    </span>
                    <span className="text-[11px] font-mono text-[#8A847A] shrink-0">
                      ({formatBytes(file.size)})
                    </span>
                  </div>
                  <button
                    onClick={() => removeQueuedFile(idx)}
                    disabled={uploadStage !== 'IDLE'}
                    className="p-1 text-[#7C766D] hover:text-rose-600 disabled:opacity-40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Processor Progress Bar */}
          {uploadStage !== 'IDLE' && (
            <div className="p-3.5 rounded-xl bg-[#F4F2EC] dark:bg-[#171615] border border-[#E4DFD3] dark:border-[#2E2C29] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium text-[#1F1E1C] dark:text-[#ECEAE4]">
                  {uploadStage === 'DONE' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  ) : uploadStage === 'ERROR' ? (
                    <AlertCircle className="w-4 h-4 text-rose-500" />
                  ) : (
                    <Loader2 className="w-4 h-4 text-[#D97757] animate-spin" />
                  )}
                  {statusMessage}
                </span>
                <span className="font-mono text-[11px] text-[#6B665E]">{progress}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#DCD6C8] dark:bg-[#2E2C29] overflow-hidden">
                <div
                  className="h-full bg-[#D97757] transition-all duration-300 rounded-full"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-[#F4F2EC]/80 dark:bg-[#191816] border-t border-[#E4DFD3] dark:border-[#2E2C29] flex items-center justify-end gap-2.5">
          <button
            onClick={onClose}
            disabled={uploadStage === 'UPLOADING' || uploadStage === 'PROCESSING'}
            className="px-4 py-2 rounded-xl text-xs font-medium text-[#5C574F] dark:text-[#B5AFA5] hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-40 cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleStartUpload}
            disabled={
              queuedFiles.length === 0 ||
              uploadStage === 'UPLOADING' ||
              uploadStage === 'PROCESSING'
            }
            className="px-4 py-2 rounded-xl text-xs font-medium bg-[#D97757] hover:bg-[#C26142] text-white disabled:opacity-40 transition-colors cursor-pointer"
          >
            {queuedFiles.length > 1
              ? `Upload & Index (${queuedFiles.length})`
              : 'Upload & Index'}
          </button>
        </div>
      </div>
    </div>
  );
}
