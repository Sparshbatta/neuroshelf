package io.github.sparshbatta.neuroshelf.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class SearchRequestDto {
    @NotBlank(message = "Query can't be empty")
    private String query;

    private UUID documentId;

    private Integer topK;

    @JsonAlias("similaritySearch")
    private Double minSimilarity;
}
