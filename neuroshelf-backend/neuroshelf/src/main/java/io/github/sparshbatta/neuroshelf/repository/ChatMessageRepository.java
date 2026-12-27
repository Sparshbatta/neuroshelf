package io.github.sparshbatta.neuroshelf.repository;

import io.github.sparshbatta.neuroshelf.entity.ChatMessage;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findByConversation_IdOrderByCreatedAtDesc(String conversationId, Limit limit);

    List<ChatMessage> findByConversation_IdOrderByCreatedAtAscIdAsc(String conversationId);

    @Query(value="SELECT * FROM chat_messages WHERE conversation_id= :conversationId ORDER BY created_at DESC LIMIT :lastN", nativeQuery = true)
    List<ChatMessage> findLastNMessages(@Param("conversationId") String conversationId, @Param("lastN") int lastN);

    void deleteByConversation_Id(String conversationId);
}
