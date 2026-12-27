package io.github.sparshbatta.neuroshelf.controller;

import io.github.sparshbatta.neuroshelf.dto.*;
import io.github.sparshbatta.neuroshelf.entity.User;
import io.github.sparshbatta.neuroshelf.service.ConversationService;
import io.github.sparshbatta.neuroshelf.service.RagService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/chats")
@Tag(name = "Chat Operations", description = "Endpoints utilized for CRUD operations on chats")
public class ChatController {

    private final RagService ragService;
    private final ConversationService conversationService;

    @PostMapping("/query")
    @Operation(summary = "Ask a question corresponding to a particular document with citations or multiple documents")
    public ResponseEntity<CustomApiResponse<ChatResponseDto>> askQuestion(
            @Valid @RequestBody ChatRequestDto chatRequestDto,
            Authentication authentication
    ) {
        User user = (User) authentication.getPrincipal();
        ChatResponseDto chatResponseDto = ragService.askQuestion(chatRequestDto, user);
        return ResponseEntity.ok(CustomApiResponse.<ChatResponseDto>builder()
                        .success(true)
                        .message("Question queried successfully")
                        .data(chatResponseDto)
                        .timestamp(LocalDateTime.now())
                        .build());
    }

    @PostMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @Operation(summary="Stream real-time QnA answer tokens via Server Sent Events (SSE)")
    public Flux<String> streamQuestion(
        @Valid @RequestBody ChatRequestDto chatRequestDto,
        Authentication authentication
    ) {
        User user = (User) authentication.getPrincipal();
        return ragService.streamQuestionAnswer(chatRequestDto, user);
    }

//    @PostMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
//    @Operation(summary = "Stream real-time QnA answer tokens via Server Sent Events (SSE)")
//    public SseEmitter streamQuestion(
//            @Valid @RequestBody ChatRequestDto chatRequestDto
//    ) {
//        SseEmitter emitter = new SseEmitter(120_000L);
//        AtomicBoolean completed = new AtomicBoolean(false);
//        Object sendLock = new Object();
//
//        Runnable completeOnce = () -> {
//            if (completed.compareAndSet(false, true)) {
//                synchronized (sendLock) {
//                    emitter.complete();
//                }
//            }
//        };
//
//        Consumer<Throwable> failOnce = ex -> {
//            if (completed.compareAndSet(false, true)) {
//                synchronized (sendLock) {
//                    emitter.completeWithError(ex);
//                }
//            }
//        };
//
//        Disposable subscription = ragService.streamQuestionAnswer(chatRequestDto)
//                .subscribe(
//                        chunk -> {
//                            if (completed.get()) return;
//                            synchronized (sendLock) {
//                                if (completed.get()) return;
//                                try {
//                                    emitter.send(SseEmitter.event().data(chunk));
//                                } catch (Exception ex) {
//                                    completed.set(true);
//                                    emitter.completeWithError(ex);
//                                }
//                            }
//                        },
//                        failOnce,
//                        completeOnce
//                );
//
//        emitter.onCompletion(() -> {
//            completed.set(true);
//            subscription.dispose();
//        });
//        emitter.onTimeout(() -> {
//            subscription.dispose();
//            completeOnce.run();
//        });
//        emitter.onError(ex -> {
//            completed.set(true);
//            subscription.dispose();
//        });
//
//        return emitter;
//    }

    @PostMapping("/search/similarity")
    @Operation(summary = "Perform semantic similarity search on persisted document vector embeddings")
    public ResponseEntity<CustomApiResponse<SearchResponseDto>> searchSimilar(
            @Valid @RequestBody SearchRequestDto searchRequestDto,
            Authentication authentication
            ) {
        User user = (User) authentication.getPrincipal();
        SearchResponseDto searchResponseDto = ragService.searchSimilarChunks(searchRequestDto, user);
        return ResponseEntity.ok(CustomApiResponse.<SearchResponseDto>builder()
                .success(true)
                .message("Similarity search performed successfully")
                .data(searchResponseDto)
                .timestamp(LocalDateTime.now())
                .build());
    }

    @GetMapping("/conversations")
    @Operation(summary = "List previous chat conversations for the authenticated user")
    public ResponseEntity<CustomApiResponse<List<ConversationSummaryDto>>> getUserConversations(
            Authentication authentication
    ) {
        User user = (User) authentication.getPrincipal();
        List<ConversationSummaryDto> conversations = conversationService.getUserConversations(user);
        return ResponseEntity.ok(CustomApiResponse.<List<ConversationSummaryDto>>builder()
                .success(true)
                .message("Conversations retrieved successfully")
                .data(conversations)
                .timestamp(LocalDateTime.now())
                .build());
    }

    @GetMapping("/conversations/{conversationId}/messages")
    @Operation(summary = "Get message history for a specific conversation owned by the authenticated user")
    public ResponseEntity<CustomApiResponse<List<ChatMessageDto>>> getConversationMessages(
            @PathVariable String conversationId,
            Authentication authentication
    ) {
        User user = (User) authentication.getPrincipal();
        List<ChatMessageDto> messages = conversationService.getConversationMessages(conversationId, user);
        return ResponseEntity.ok(CustomApiResponse.<List<ChatMessageDto>>builder()
                .success(true)
                .message("Conversation messages retrieved successfully")
                .data(messages)
                .timestamp(LocalDateTime.now())
                .build());
    }

    @DeleteMapping("/conversations/{conversationId}")
    @Operation(summary = "Delete a conversation and all its messages owned by the authenticated user")
    public ResponseEntity<CustomApiResponse<Void>> deleteConversation(
            @PathVariable String conversationId,
            Authentication authentication
    ) {
        User user = (User) authentication.getPrincipal();
        conversationService.deleteConversation(conversationId, user);
        return ResponseEntity.ok(CustomApiResponse.<Void>builder()
                .success(true)
                .message("Conversation deleted successfully")
                .data(null)
                .timestamp(LocalDateTime.now())
                .build());
    }
}
