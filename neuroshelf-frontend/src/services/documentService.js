import apiClient, { unwrapApiData } from './apiClient';

function normalizeDocument(doc) {
  if (!doc || typeof doc !== 'object') return doc;
  const docStatus = doc.docStatus ?? doc.status ?? 'UNKNOWN';
  const chunkCount = doc.chunkCount ?? doc.chunksCreated ?? doc.chunks ?? 0;

  return {
    ...doc,
    id: doc.id,
    fileName: doc.fileName ?? doc.name ?? 'Untitled Document',
    contentType: doc.contentType ?? null,
    docStatus,
    status: docStatus,
    chunkCount,
    fileSize: doc.fileSize ?? doc.size ?? 0,
    totalPages: doc.totalPages ?? doc.pages ?? null,
    errorMessage: doc.errorMessage ?? null,
    createdAt: doc.createdAt ?? doc.uploadedAt ?? null,
    updatedAt: doc.updatedAt ?? null,
  };
}

export const documentService = {
  /**
   * GET /api/v1/documents/user -> CustomApiResponse<List<DocumentMetadataDto>>
   */
  async listDocuments() {
    const response = await apiClient.get('/api/v1/documents/user');
    const unwrapped = unwrapApiData(response?.data ?? response);
    const list = Array.isArray(unwrapped)
      ? unwrapped
      : unwrapped?.documents ?? unwrapped?.content ?? unwrapped?.items ?? [];
    return list.map(normalizeDocument);
  },

  /**
   * GET /api/v1/documents/{id} -> CustomApiResponse<DocumentMetadataDto>
   */
  async getDocumentById(id) {
    const response = await apiClient.get(`/api/v1/documents/${encodeURIComponent(id)}`);
    return normalizeDocument(unwrapApiData(response?.data ?? response));
  },

  /**
   * POST /api/v1/documents/upload (multipart field: file) -> CustomApiResponse<DocumentResponseDto>
   */
  async uploadSingleDocument(file, onUploadProgress) {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post('/api/v1/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
    return normalizeDocument(unwrapApiData(response?.data ?? response));
  },

  /**
   * POST /api/v1/documents/upload-multiple (multipart field: files) -> CustomApiResponse<List<DocumentResponseDto>>
   */
  async uploadMultipleDocuments(files, onUploadProgress) {
    const formData = new FormData();
    for (const file of files) {
      formData.append('files', file);
    }
    const response = await apiClient.post('/api/v1/documents/upload-multiple', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
    const unwrapped = unwrapApiData(response?.data ?? response);
    return Array.isArray(unwrapped) ? unwrapped.map(normalizeDocument) : unwrapped;
  },

  /**
   * DELETE /api/v1/documents/{id} -> CustomApiResponse<Void>
   */
  async deleteDocument(id) {
    const response = await apiClient.delete(`/api/v1/documents/${encodeURIComponent(id)}`);
    return unwrapApiData(response?.data ?? response);
  },
};
