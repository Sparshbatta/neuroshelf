package io.github.sparshbatta.neuroshelf.service;

import io.github.sparshbatta.neuroshelf.config.AppProperties;
import io.github.sparshbatta.neuroshelf.dto.*;
import io.github.sparshbatta.neuroshelf.entity.Conversation;
import io.github.sparshbatta.neuroshelf.entity.User;
import io.github.sparshbatta.neuroshelf.exception.DocumentProcessingException;
import io.github.sparshbatta.neuroshelf.repository.ConversationRepository;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.Filter;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.scheduler.Schedulers;
import reactor.util.retry.Retry;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class RagService {
    private static final Logger LOGGER = LoggerFactory.getLogger(RagService.class);
    private static final String CITATIONS_PREFIX = "__CITATIONS__:";

    private final VectorStore vectorStore;
    private final AppProperties appProperties;
    private final ChatClient chatClient;
    private final ObjectMapper objectMapper;

    private final ConversationRepository conversationRepository;

    //to ask any queries related to a document
    public ChatResponseDto askQuestion(ChatRequestDto request, User user) {
        long startTime = System.currentTimeMillis();

        String conversationId = resolveConversationId(request.getConversationId());

        conversationExistenceChecker(conversationId, user, request.getQuestion());

        LOGGER.info("Processing query: {}, scoped documentId: {}", request.getQuestion(), request.getDocumentId());
        List<Document> similarDocuments = this.retrieveRelevantDocuments(
                request.getQuestion(),
                request.getDocumentId(),
                request.getTopK(),
                request.getMinSimilarity(),
                user
        );

        List<CitationDto> citationDtos = similarDocuments.stream()
                .map(this::mapToCitation)
                .toList();

        String contextText = buildContextString(similarDocuments);

//        String prompt = buildPrompt(request.getQuestion(), contextText);

        String answer = this.chatClient.prompt()
                .system(system -> system.param("document_context", contextText))
                .user(request.getQuestion())
                .advisors(a -> a.param(ChatMemory.CONVERSATION_ID, conversationId))
                .call()
                .content();

        long responseTime = System.currentTimeMillis() - startTime;
        LOGGER.info("Completed Q&A in {} ms with {} citations", responseTime, citationDtos.size());

        return ChatResponseDto.builder()
                .answer(answer)
                .conversationId(conversationId)
                .citations(citationDtos)
                .responseTimeMs(responseTime)
                .build();
    }

    private String resolveConversationId(String rawConversationId) {
        return (rawConversationId == null || rawConversationId.isBlank())
                ? UUID.randomUUID().toString()
                : rawConversationId;
    }

    private void conversationExistenceChecker(String conversationId, User user, @NotBlank(message = "Question cannot be empty") String question) {
        conversationRepository.findById(conversationId)
                .ifPresentOrElse(
                        existing -> {
                            if (existing.getUser() == null || !existing.getUser().getId().equals(user.getId())) {
                                throw new IllegalArgumentException("Conversation does not belong to the authenticated user");
                            }
                        },
                        () -> {
                            String title = question.length() > 50 ? question.substring(0, 48) + "...." : question;

                            conversationRepository.save(Conversation.builder()
                                    .id(conversationId)
                                    .title(title)
                                    .user(user)
                                    .createdAt(LocalDateTime.now())
                                    .updatedAt(LocalDateTime.now())
                                    .build()
                            );
                        }
                );
    }

    public Flux<String> streamQuestionAnswer(ChatRequestDto chatRequestDto, User user) {
        long streamStartMs = System.currentTimeMillis();
        String conversationId = resolveConversationId(chatRequestDto.getConversationId());
        LOGGER.info("[STREAM {}] Starting query: '{}' (conversationId: {})", streamStartMs, chatRequestDto.getQuestion(), conversationId);

        return Flux.defer(() -> {
            conversationExistenceChecker(conversationId, user, chatRequestDto.getQuestion());

            long retrievalStartMs = System.currentTimeMillis();
            List<Document> relevantDocuments = retrieveRelevantDocuments(
                    chatRequestDto.getQuestion(),
                    chatRequestDto.getDocumentId(),
                    chatRequestDto.getTopK(),
                    chatRequestDto.getMinSimilarity(),
                    user
            );
            LOGGER.info(
                    "[STREAM {}] Retrieval finished in {} ms (+{} ms total) with {} chunks",
                    streamStartMs,
                    System.currentTimeMillis() - retrievalStartMs,
                    System.currentTimeMillis() - streamStartMs,
                    relevantDocuments.size()
            );

            List<CitationDto> citationDtos = relevantDocuments.stream()
                    .map(this::mapToCitation)
                    .toList();

            String citationsEvent = serializeCitationsEvent(citationDtos);
            String contextText = buildContextString(relevantDocuments);
//            String userPrompt = buildPrompt(chatRequestDto.getQuestion(), contextText);

            Flux<String> tokenStream = chatClient
                    .prompt()
                    .system(system -> system.param("document_context", contextText))
                    .user(chatRequestDto.getQuestion())
                    .advisors(a -> a.param(ChatMemory.CONVERSATION_ID, conversationId))
                    .stream()
                    .content()
                    .doOnSubscribe(sub -> LOGGER.info(
                            "[STREAM {}] Subscribed to ChatClient tokenStream at +{} ms",
                            streamStartMs,
                            System.currentTimeMillis() - streamStartMs
                    ))
                    .doOnNext(chunk -> LOGGER.info(
                            "[STREAM {}] Token at +{} ms (len={}): {}",
                            streamStartMs,
                            System.currentTimeMillis() - streamStartMs,
                            chunk != null ? chunk.length() : 0,
                            chunk
                    ))
                    .doOnComplete(() -> LOGGER.info(
                            "[STREAM {}] Token stream completed at +{} ms",
                            streamStartMs,
                            System.currentTimeMillis() - streamStartMs
                    ))
                    .doOnError(ex -> LOGGER.error(
                            "[STREAM {}] Token stream error at +{} ms",
                            streamStartMs,
                            System.currentTimeMillis() - streamStartMs,
                            ex
                    ))
                    .retryWhen(Retry.backoff(2, Duration.ofMillis(400))
                            .filter(this::isTransitionStreamError))
                    .onErrorResume(ex -> {
                        LOGGER.error(
                                "[STREAM {}] Fallback triggered for query: '{}'",
                                streamStartMs,
                                chatRequestDto.getQuestion(),
                                ex
                        );
                        return Flux.just("\n\n[Stream interrupted due to a temporary backend error. Please try again.]");
                    });

            return Flux.concat(
                    Flux.just(citationsEvent).doOnNext(ev -> LOGGER.info(
                            "[STREAM {}] Emitted citations event at +{} ms",
                            streamStartMs,
                            System.currentTimeMillis() - streamStartMs
                    )),
                    tokenStream
            );
        }).subscribeOn(Schedulers.boundedElastic(), false);
    }

//    //this streams questions and answers
//    public Flux<String> streamQuestionAnswer(ChatRequestDto chatRequestDto) {
//        long streamStartMs = System.currentTimeMillis();
//        LOGGER.info("[STREAM {}] Starting query: '{}'", streamStartMs, chatRequestDto.getQuestion());
//
//        return Flux.defer(() -> {
//                    long retrievalStartMs = System.currentTimeMillis();
//                    List<Document> relevantDocuments = retrieveRelevantDocuments(
//                            chatRequestDto.getQuestion(),
//                            chatRequestDto.getDocumentId(),
//                            chatRequestDto.getTopK(),
//                            chatRequestDto.getMinSimilarity()
//                    );
//
//            LOGGER.info(
//                    "[STREAM {}] Retrieval finished in {} ms (+{} ms total) with {} chunks",
//                    streamStartMs,
//                    System.currentTimeMillis() - retrievalStartMs,
//                    System.currentTimeMillis() - streamStartMs,
//                    relevantDocuments.size()
//            );
//
//                    List<CitationDto> citationDtos = relevantDocuments.stream().map(this::mapToCitation).toList();
//
//                    String citationsEvent = serializeCitationsEvent(citationDtos);
//                    String contextText = buildContextString(relevantDocuments);
//                    String userPrompt = buildPrompt(chatRequestDto.getQuestion(), contextText);
//
//                    Flux<String> tokenStream = chatClient
//                            .prompt()
//                            .user(userPrompt)
//                            .stream()
//                            .content()
//                            .retryWhen(Retry.backoff(2, Duration.ofMillis(400)).filter(this::isTransitionStreamError))
//                            .onErrorResume(ex -> {
//                                LOGGER.error("Error while streaming response for query: {}", chatRequestDto.getQuestion(), ex);
//                                return Flux.just("\\n\\n[Stream interrupted due to a temporary backend error. Please try again.]");
//                            });
//
//                    return Flux.concat(Flux.just(citationsEvent), tokenStream);
//        });
//    }

    private boolean isTransitionStreamError(Throwable throwable) {
        Throwable current = throwable;
        while (current != null) {
            String message = current.getMessage() != null ? current.getMessage() : "";
            String className = current.getClass().getName();
            if (message.contains("503") || message.contains("UNAVAILABLE") || className.contains("ServerException")) {
                return true;
            }
            current = current.getCause();
        }
        return false;
    }

    private String serializeCitationsEvent(List<CitationDto> citationDtos) {
        try {
            return CITATIONS_PREFIX + objectMapper.writeValueAsString(citationDtos);
        } catch (Exception e) {
            LOGGER.warn("Failed to serialize citations for stream", e);
            return CITATIONS_PREFIX + "[]";
        }
    }

//    private String buildPrompt(@NotBlank(message = "Question cannot be empty") String question, String contextText) {
//        if (contextText != null && !contextText.isBlank()) {
//            return String.format("""
//                                    Document Context:
//                                    ---------------------
//                                    %s
//                                    ---------------------
//                                    User Message / Question: %s
//                                    Instructions:
//                    - If the user's question relates to the document context above, prioritize answering using that context and reference the relevant sections or source files.
//                    - If the user is asking a general question, greeting, or discussing topics beyond the document context, respond helpfully and conversationally using your general knowledge, weaving in relevant document context where applicable.
//                    - If the document context doesn't contain the answer, say so plainly rather than guessing.
//                    - Always preserve normal single spaces between words, after punctuation (such as periods, commas, colons, and exclamation marks), and outside inline Markdown formatting (such as **bold**). Never merge separate words into one token.
//                    """, contextText, question);
//        } else {
//            return String.format("""
//                                    User Message / Question: %s
//
//                                    Instructions:
//                    - Respond helpfully, accurately, and conversationally to the user's message using your broad knowledge base.
//                    - Always preserve normal single spaces between words, after punctuation (such as periods, commas, colons, and exclamation marks), and outside inline Markdown formatting (such as **bold**). Never merge separate words into one token.
//                    """, question);
//        }
//    }

    private String buildContextString(List<Document> similarDocuments) {
        if (similarDocuments == null || similarDocuments.isEmpty()) {
            return "";
        }

        return similarDocuments.stream()
                .map(doc -> {
                    String fileName = (String) doc.getMetadata().getOrDefault("fileName", "Unknown file");
                    Object page = doc.getMetadata().getOrDefault("pageNumber", "N/A");

                    return String.format("[Source: %s | Page: %s]\n%s", fileName, page, doc.getText());
                }).collect(Collectors.joining("\n\n--\n\n"));
    }

    private CitationDto mapToCitation(Document document) {
        Map<String, Object> metadata = document.getMetadata();
        UUID docId = null;

        if (metadata.get("documentId") != null) {
            try {
                docId = UUID.fromString(metadata.get("documentId").toString());
            } catch (Exception ignore) {

            }
        }
        Integer chunkIndex = null;
        if (metadata.get("chunkIndex") instanceof Number n) {
            chunkIndex = n.intValue();
        }

        Integer pageNumber = null;
        if (metadata.get("pageNumber") instanceof Number n) {
            pageNumber = n.intValue();
        } else if (metadata.get("page_number") instanceof Number n) {
            pageNumber = n.intValue();
        }

        Double score = null;
        if (metadata.get("distance") instanceof Number n) {
            score = 1.0 - n.doubleValue();
        }

        return CitationDto.builder()
                .documentId(docId)
                .fileName(metadata.getOrDefault("fileName", "Unknown").toString())
                .chunkIndex(chunkIndex)
                .pageNumber(pageNumber)
                .snippet(document.getText())
                .similarityScore(score)
                .metadata(metadata)
                .build();
    }

    public SearchResponseDto searchSimilarChunks(SearchRequestDto searchRequestDto, User user) {

        /* 1. Retrieve matching docs using search request's query */
        List<Document> matchedDocs = retrieveRelevantDocuments(
                searchRequestDto.getQuery(),
                searchRequestDto.getDocumentId(),
                searchRequestDto.getTopK(),
                searchRequestDto.getMinSimilarity(),
                user
        );

        List<CitationDto> citations = matchedDocs.stream()
                .map(this::mapToCitation).toList();

        return SearchResponseDto.builder()
                .query(searchRequestDto.getQuery())
                .totalMatches(citations.size())
                .matches(citations)
                .build();
    }


    //this is a very important method which fetches the list of similar/relevant documents from vector DB
    private List<Document> retrieveRelevantDocuments(@NotBlank(message = "Query can't be empty") String query, UUID documentId, Integer topK, Double minSimilarity, User user) {
        int effectiveTopK = (topK != null && topK > 0) ? topK : appProperties.getRag().getTopK();
        double effectiveSimilarity = (minSimilarity != null && minSimilarity > 0) ? minSimilarity : appProperties.getRag().getSimilarityThreshold();

        SearchRequest.Builder searchRequestBuilder = SearchRequest
                .builder()
                .query(query)
                .topK(effectiveTopK);

        if (effectiveSimilarity > 0.0) {
            searchRequestBuilder.similarityThreshold(effectiveSimilarity);
        }

        FilterExpressionBuilder filterExpressionBuilder = new FilterExpressionBuilder();
        Filter.Expression filterExpression;
        if (documentId != null) {
            LOGGER.info("Filtering from document: {}", documentId);
            filterExpression = filterExpressionBuilder
                    .and(filterExpressionBuilder.eq("userId", user.getId().toString()),
                            filterExpressionBuilder.eq("documentId", documentId.toString()))
                    .build();
        } else {
            //user wants all of its documents to be considered for context
            filterExpression = filterExpressionBuilder.eq("userId", user.getId().toString()).build();
        }
        searchRequestBuilder.filterExpression(filterExpression);

        //try searching in the pg vector db using vectorstore
        try {
            List<Document> documents = vectorStore.similaritySearch(searchRequestBuilder.build());
            LOGGER.info("Retrieved {} chunks for query: '{}' (scoped docId: {})", documents.size(), query, documentId);
            return documents;
        } catch (Exception e) {
            LOGGER.error("Similarity search failed for query: '{}'", query, e);
            throw new DocumentProcessingException("Similarity search failed: " + e.getMessage(), e);
        }
    }
}
