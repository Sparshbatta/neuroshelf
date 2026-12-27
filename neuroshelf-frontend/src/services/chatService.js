import apiClient, { API_BASE_URL, unwrapApiData } from './apiClient';
import { getStoredToken, clearAuthSession, emitUnauthorized } from './authService';
export { searchSimilarity } from './searchService';

const CITATIONS_PREFIX = '__CITATIONS__:';

function stripCitationPrefix(text) {
  const trimmed = text.trim();
  if (trimmed.startsWith(CITATIONS_PREFIX)) {
    return { matched: true, rest: trimmed.slice(CITATIONS_PREFIX.length).trim() };
  }
  if (/^__CITATIONS__:?\s*/i.test(trimmed)) {
    return {
      matched: true,
      rest: trimmed.replace(/^__CITATIONS__:?\s*/i, '').trim(),
    };
  }
  if (/^CITATIONS:?\s*/i.test(trimmed)) {
    return {
      matched: true,
      rest: trimmed.replace(/^CITATIONS:?\s*/i, '').trim(),
    };
  }
  return { matched: false, rest: text };
}

function normalizeCitationsPayload(parsed) {
  if (Array.isArray(parsed)) return parsed;
  if (Array.isArray(parsed?.citations)) return parsed.citations;
  if (Array.isArray(parsed?.chunks)) return parsed.chunks;
  return null;
}

function extractJsonToken(rawPayload) {
  const trimmed = rawPayload.trim();
  if (
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    try {
      const parsed = unwrapApiData(JSON.parse(trimmed));
      if (typeof parsed === 'string') return parsed;
      if (parsed && typeof parsed === 'object') {
        return (
          parsed.answer ??
          parsed.token ??
          parsed.delta ??
          parsed.chunk ??
          parsed.content ??
          parsed.message ??
          ''
        );
      }
    } catch {
      return rawPayload;
    }
  }
  return rawPayload;
}

/**
 * Streams tokens and citation metadata from POST /api/v1/chats/stream.
 * Sends ChatRequestDto: { question, documentId, topK, minSimilarity, conversationId }
 * Handles:
 * - Bearer JWT authentication & 401 session expiration event
 * - __CITATIONS__:[...] or CITATIONS:[...] payloads split across chunks/lines
 * - SSE `data:` framing (preserving leading spaces & empty data lines as newlines)
 * - Plain text / raw token streams
 */
export async function streamChatQuery(
  { question, documentId = null, topK = null, minSimilarity = null, conversationId = null },
  { onToken, onCitations, onDone, signal } = {}
) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'text/event-stream, text/plain, */*',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const body = {
    question,
    ...(documentId ? { documentId } : {}),
    ...(topK != null ? { topK } : {}),
    ...(minSimilarity != null ? { minSimilarity } : {}),
    ...(conversationId ? { conversationId } : {}),
  };

  const response = await fetch(`${API_BASE_URL}/api/v1/chats/stream`, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(body),
    signal,
  });

  if (response.status === 401) {
    clearAuthSession();
    emitUnauthorized('Your session has expired. Please sign in again.');
    throw new Error('Session expired. Please sign in again.');
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(errText || `Stream request failed with status ${response.status}`);
  }

  let fullText = '';
  let citations = [];
  let resolvedConversationId = conversationId;

  const emitToken = (piece) => {
    if (!piece) return;
    fullText += piece;
    onToken?.(piece);
  };

  const emitCitations = (list) => {
    if (!Array.isArray(list)) return;
    citations = list;
    onCitations?.(citations);
  };

  if (!response.body) {
    const text = await response.text();
    if (text) {
      const lines = text.replace(/\r\n/g, '\n').split('\n');
      for (const line of lines) {
        const { matched, rest } = stripCitationPrefix(line);
        if (matched && rest) {
          try {
            const parsed = normalizeCitationsPayload(JSON.parse(rest));
            if (parsed) {
              emitCitations(parsed);
              continue;
            }
          } catch {
            // Fall through to emitting text
          }
        }
        emitToken(line);
      }
    }
    const result = { answer: fullText, citations, conversationId: resolvedConversationId };
    onDone?.(result);
    return result;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let isSseStream = false;
  let hasDataInEvent = false;

  // Collector state for citation JSON spanning multiple SSE frames/chunks
  let collectingCitations = false;
  let citationJsonBuffer = '';
  let bracketDepth = 0;
  let inString = false;
  let escaped = false;

  const resetCitationCollector = () => {
    collectingCitations = false;
    citationJsonBuffer = '';
    bracketDepth = 0;
    inString = false;
    escaped = false;
  };

  const appendToCitationCollector = (segment) => {
    citationJsonBuffer += segment;

    for (let i = 0; i < segment.length; i += 1) {
      const ch = segment[i];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\' && inString) {
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        continue;
      }
      if (!inString) {
        if (ch === '[' || ch === '{') bracketDepth += 1;
        else if (ch === ']' || ch === '}') bracketDepth -= 1;
      }
    }

    const trimmed = citationJsonBuffer.trim();
    const hasOpened = trimmed.startsWith('[') || trimmed.startsWith('{');
    if (hasOpened && bracketDepth <= 0) {
      try {
        const list = normalizeCitationsPayload(JSON.parse(trimmed));
        resetCitationCollector();
        if (list) {
          emitCitations(list);
          return { consumed: true };
        }
      } catch {
        // Incomplete or invalid JSON; continue buffering
      }
    }
    return { consumed: true };
  };

  const feedCitationText = (text) => {
    if (!collectingCitations) {
      const { matched, rest } = stripCitationPrefix(text);
      if (!matched) return { consumed: false };
      collectingCitations = true;
      citationJsonBuffer = '';
      bracketDepth = 0;
      inString = false;
      escaped = false;
      return appendToCitationCollector(rest);
    }
    return appendToCitationCollector(text);
  };

  const flushIncompleteCitationIfNeeded = () => {
    if (!collectingCitations) return;
    const trimmed = citationJsonBuffer.trim();
    try {
      const list = normalizeCitationsPayload(JSON.parse(trimmed));
      resetCitationCollector();
      if (list) {
        emitCitations(list);
        return;
      }
    } catch {
      if (trimmed) {
        emitToken(trimmed);
      }
    }
    resetCitationCollector();
  };

  const processLine = (rawLine) => {
    const line = rawLine.replace(/\r$/, '');

    if (line === '') {
      if (collectingCitations) {
        flushIncompleteCitationIfNeeded();
      }
      hasDataInEvent = false;
      return;
    }

    if (line.startsWith(':')) return;

    if (line.startsWith('data:')) {
      isSseStream = true;
      const rawData = line.slice(5);
      if (rawData.trim() === '[DONE]') {
        flushIncompleteCitationIfNeeded();
        return;
      }

      if (feedCitationText(rawData).consumed) {
        return;
      }

      const prefix = hasDataInEvent ? '\n' : '';
      hasDataInEvent = true;

      if (rawData === '') {
        emitToken(prefix);
        return;
      }

      // Check for conversationId inside JSON event chunks
      const trimmed = rawData.trim();
      if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
        try {
          const parsed = unwrapApiData(JSON.parse(trimmed));
          if (parsed && typeof parsed === 'object') {
            if (parsed.conversationId) {
              resolvedConversationId = parsed.conversationId;
            }
            if (Array.isArray(parsed.citations) && parsed.citations.length > 0) {
              emitCitations(parsed.citations);
            }
          }
        } catch {
          // Not JSON; handle as token text below
        }
      }

      emitToken(prefix + extractJsonToken(rawData));
      return;
    }

    if (collectingCitations || stripCitationPrefix(line).matched) {
      if (feedCitationText(line).consumed) {
        return;
      }
    }

    emitToken(line);
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const decoded = decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');

      if (
        !isSseStream &&
        !collectingCitations &&
        !decoded.includes('data:') &&
        !stripCitationPrefix(decoded).matched
      ) {
        emitToken(decoded);
        continue;
      }

      isSseStream = true;
      buffer += decoded;
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        processLine(line);
      }
    }

    if (buffer) {
      processLine(buffer);
    }
    flushIncompleteCitationIfNeeded();
  } finally {
    reader.releaseLock();
  }

  const result = { answer: fullText, citations, conversationId: resolvedConversationId };
  onDone?.(result);
  return result;
}

/**
 * Non-streaming Q&A with citations via POST /api/v1/chats/query -> ChatResponseDto
 */
export async function queryChat({
  question,
  documentId = null,
  topK = null,
  minSimilarity = null,
  conversationId = null,
}) {
  const { data } = await apiClient.post('/api/v1/chats/query', {
    question,
    ...(documentId ? { documentId } : {}),
    ...(topK != null ? { topK } : {}),
    ...(minSimilarity != null ? { minSimilarity } : {}),
    ...(conversationId ? { conversationId } : {}),
  });

  const payload = unwrapApiData(data) || {};
  return {
    answer: payload.answer ?? '',
    conversationId: payload.conversationId ?? conversationId,
    citations: Array.isArray(payload.citations) ? payload.citations : [],
    responseTimeMs: payload.responseTimeMs ?? null,
  };
}

/**
 * List previous conversations for the authenticated user.
 * GET /api/v1/chats/conversations -> CustomApiResponse<List<ConversationSummaryDto>>
 */
export async function getConversations() {
  const { data } = await apiClient.get('/api/v1/chats/conversations');
  const payload = unwrapApiData(data);
  return Array.isArray(payload) ? payload : [];
}

/**
 * Fetch chronological messages for a specific conversation.
 * GET /api/v1/chats/conversations/{conversationId}/messages -> CustomApiResponse<List<ChatMessageDto>>
 */
export async function getConversationMessages(conversationId) {
  const { data } = await apiClient.get(
    `/api/v1/chats/conversations/${encodeURIComponent(conversationId)}/messages`
  );
  const payload = unwrapApiData(data);
  return Array.isArray(payload) ? payload : [];
}

/**
 * Delete a conversation and all its messages.
 * DELETE /api/v1/chats/conversations/{conversationId} -> CustomApiResponse<Void>
 */
export async function deleteConversation(conversationId) {
  const { data } = await apiClient.delete(
    `/api/v1/chats/conversations/${encodeURIComponent(conversationId)}`
  );
  return unwrapApiData(data);
}
