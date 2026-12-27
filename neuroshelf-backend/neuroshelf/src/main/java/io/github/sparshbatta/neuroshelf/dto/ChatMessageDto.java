package io.github.sparshbatta.neuroshelf.dto;

import io.github.sparshbatta.neuroshelf.entity.MessageType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatMessageDto {
    private Long id;
    private MessageType messageType;
    private String content;
    private LocalDateTime createdAt;
}
