package io.github.sparshbatta.neuroshelf.service;

import io.github.sparshbatta.neuroshelf.dto.ChatMessageDto;
import io.github.sparshbatta.neuroshelf.dto.ConversationSummaryDto;
import io.github.sparshbatta.neuroshelf.entity.Conversation;
import io.github.sparshbatta.neuroshelf.entity.MessageType;
import io.github.sparshbatta.neuroshelf.entity.User;
import io.github.sparshbatta.neuroshelf.exception.ResourceNotFoundException;
import io.github.sparshbatta.neuroshelf.repository.ChatMessageRepository;
import io.github.sparshbatta.neuroshelf.repository.ConversationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ConversationService {

    private final ConversationRepository conversationRepository;
    private final ChatMessageRepository chatMessageRepository;

    @Transactional(readOnly = true)
    public List<ConversationSummaryDto> getUserConversations(User user) {
        return conversationRepository.findByUserOrderByUpdatedAtDesc(user)
                .stream()
                .map(conv -> ConversationSummaryDto.builder()
                        .id(conv.getId())
                        .title(conv.getTitle())
                        .createdAt(conv.getCreatedAt())
                        .updatedAt(conv.getUpdatedAt())
                        .build())
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ChatMessageDto> getConversationMessages(String conversationId, User user) {
        conversationRepository.findByIdAndUser(conversationId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Conversation not found"));

        return chatMessageRepository.findByConversation_IdOrderByCreatedAtAscIdAsc(conversationId)
                .stream()
                .filter(msg -> msg.getMessageType() != MessageType.SYSTEM)
                .map(msg -> ChatMessageDto.builder()
                        .id(msg.getId())
                        .messageType(msg.getMessageType())
                        .content(msg.getContent())
                        .createdAt(msg.getCreatedAt())
                        .build())
                .toList();
    }

    @Transactional
    public void deleteConversation(String conversationId, User user) {
        Conversation conversation = conversationRepository.findByIdAndUser(conversationId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Conversation not found"));

        conversationRepository.delete(conversation);
    }
}
