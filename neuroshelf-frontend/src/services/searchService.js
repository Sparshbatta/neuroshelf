import apiClient, { unwrapApiData } from './apiClient';

/**
 * POST /api/v1/chats/search/similarity
 * Request: SearchRequestDto { query, documentId, topK, minSimilarity }
 * Response: CustomApiResponse<SearchResponseDto> { query, totalMatches, matches: CitationDto[] }
 */
export async function searchSimilarity({
  query,
  documentId = null,
  topK = null,
  minSimilarity = null,
  similaritySearch = null,
}) {
  const effectiveMinSimilarity = minSimilarity ?? similaritySearch;

  const { data } = await apiClient.post('/api/v1/chats/search/similarity', {
    query,
    ...(documentId ? { documentId } : {}),
    ...(topK != null ? { topK } : {}),
    ...(effectiveMinSimilarity != null ? { minSimilarity: effectiveMinSimilarity } : {}),
  });

  const payload = unwrapApiData(data) || {};
  const rawMatches = Array.isArray(payload.matches)
    ? payload.matches
    : Array.isArray(payload.citations)
      ? payload.citations
      : [];

  return {
    query: payload.query ?? query,
    totalMatches:
      typeof payload.totalMatches === 'number' ? payload.totalMatches : rawMatches.length,
    matches: rawMatches,
  };
}

export const searchService = {
  searchSimilarity,
};

export default searchService;
