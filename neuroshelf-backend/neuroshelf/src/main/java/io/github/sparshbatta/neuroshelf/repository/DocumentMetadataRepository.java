package io.github.sparshbatta.neuroshelf.repository;

import io.github.sparshbatta.neuroshelf.entity.DocMeta;
import io.github.sparshbatta.neuroshelf.entity.DocStatus;
import io.github.sparshbatta.neuroshelf.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DocumentMetadataRepository extends JpaRepository<DocMeta, UUID> {
    List<DocMeta> findByDocStatus(DocStatus status);
    List<DocMeta> findAllByOrderByCreatedAtDesc();
    List<DocMeta> findByUserOrderByCreatedAtDesc(User user);

    Optional<DocMeta> findByIdAndUser(UUID id, User user);

}
