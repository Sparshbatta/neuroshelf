package io.github.sparshbatta.neuroshelf.repository;

import io.github.sparshbatta.neuroshelf.entity.Conversation;
import io.github.sparshbatta.neuroshelf.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ConversationRepository extends JpaRepository<Conversation, String> {
    List<Conversation> findByUserOrderByUpdatedAtDesc(User user);
    Optional<Conversation> findByIdAndUser(String id, User user);
    void deleteByIdAndUser(String id, User user);

}
