package io.github.sparshbatta.neuroshelf.dto;

import io.github.sparshbatta.neuroshelf.entity.DocStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class DocumentResponseDto {
    private UUID id;
    private String fileName;
    private Long fileSize;
    private DocStatus docStatus;
    private Integer chunksCreated;
    private String message;
    private Long userId;
}
