package io.github.sparshbatta.neuroshelf.service;

import io.github.sparshbatta.neuroshelf.entity.ChatMessage;
import io.github.sparshbatta.neuroshelf.entity.Conversation;
import io.github.sparshbatta.neuroshelf.entity.MessageType;
import io.github.sparshbatta.neuroshelf.repository.ChatMessageRepository;
import io.github.sparshbatta.neuroshelf.repository.ConversationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.messages.Message;
import org.springframework.ai.chat.messages.SystemMessage;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class JpaChatMemory implements ChatMemory {

    private final ConversationRepository conversationRepository;

    private final ChatMessageRepository chatMessageRepository;

    @Override
    @Transactional
    public void add(String conversationId, List<Message> messages) {
        if(messages==null || messages.isEmpty()) {
            return;
        }

        //get an existing conversation or create a new one
        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseGet(() -> {
                    log.warn("Conversation {} not found when adding messages. Creating placeholder.", conversationId);
                    return conversationRepository.save(
                            Conversation.builder()
                                    .id(conversationId)
                                    .title("New Conversation")
                                    .createdAt(LocalDateTime.now())
                                    .updatedAt(LocalDateTime.now())
                                    .build()
                    );
                });

        for(Message message: messages) {
            MessageType messageType = switch (message.getMessageType()) {
                case ASSISTANT -> MessageType.ASSISTANT;
                case SYSTEM -> MessageType.SYSTEM;
                default -> MessageType.USER;
            };

            ChatMessage chatMessage = ChatMessage.builder()
                    .conversation(conversation)
                    .messageType(messageType)
                    .content(message.getText())
                    .createdAt(LocalDateTime.now())
                    .build();

            chatMessageRepository.save(chatMessage);

        }

        conversation.setUpdatedAt(LocalDateTime.now());
        conversationRepository.save(conversation);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Message> get(String conversationId) {
        List<ChatMessage> all = chatMessageRepository.findByConversation_IdOrderByCreatedAtDesc(conversationId, Limit.of(5));

        if(all==null || all.isEmpty()) {
            return Collections.emptyList();
        }

        Collections.reverse(all);

        List<Message> conversationMessages = new ArrayList<>();

        for(ChatMessage chatMessage: all) {
            switch(chatMessage.getMessageType()) {
                case USER -> conversationMessages.add(new UserMessage(chatMessage.getContent()));
                case SYSTEM -> conversationMessages.add(new SystemMessage(chatMessage.getContent()));
                case ASSISTANT -> conversationMessages.add(new AssistantMessage(chatMessage.getContent()));
            }
        }

        log.info("Loaded {} messages for conversation {}", conversationMessages.size(), conversationId);

        return conversationMessages;
    }

    @Override
    public void clear(String conversationId) {
        chatMessageRepository.deleteByConversation_Id(conversationId);
    }
}
