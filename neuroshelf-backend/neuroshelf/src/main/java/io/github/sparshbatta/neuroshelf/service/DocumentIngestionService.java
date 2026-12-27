package io.github.sparshbatta.neuroshelf.service;

import io.github.sparshbatta.neuroshelf.config.AppProperties;
import io.github.sparshbatta.neuroshelf.entity.DocMeta;
import io.github.sparshbatta.neuroshelf.entity.DocStatus;
import io.github.sparshbatta.neuroshelf.exception.DocumentProcessingException;
import io.github.sparshbatta.neuroshelf.repository.DocumentMetadataRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.document.Document;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class DocumentIngestionService {

    private static final Logger LOGGER = LoggerFactory.getLogger(DocumentIngestionService.class);

    private final VectorStore vectorStore;

    private final DocumentMetadataRepository documentMetadataRepository;

    private final AppProperties appProperties;

    public int ingest(DocMeta documentMetadata, List<Document> parsedDocuments) {
        LOGGER.info("Ingesting document [id={}, name={}, size={}]", documentMetadata.getId(), documentMetadata.getFileName(), documentMetadata.getFileSize());

        try {
            documentMetadata.setDocStatus(DocStatus.PROCESSING);
            documentMetadata.setTotalPages(parsedDocuments.size());

            //1. Text chunking using TokenTextSplitter
            TokenTextSplitter tokenTextSplitter = TokenTextSplitter.builder()
                    .withChunkSize(appProperties.getRag().getChunkSize())
                    .withMinChunkSizeChars(appProperties.getRag().getMinChunkSizeChars())
                    .withMinChunkLengthToEmbed(appProperties.getRag().getMinChunkLengthToEmbed())
                    .build();

            List<Document> chunks = tokenTextSplitter.apply(parsedDocuments);

            if(chunks.isEmpty()) {
                documentMetadata.setDocStatus(DocStatus.FAILED);
                documentMetadata.setErrorMessage("Document appears to be empty or unscannable");
                documentMetadataRepository.save(documentMetadata);
                return 0;
            }

            //2. Metadata enrichment on each chunk
            List<Document> enrichedChunks = new ArrayList<>();

            for(int i=0;i<chunks.size();i++) {
                Document chunk = chunks.get(i);
                Map<String, Object> enrichedMetaData = new HashMap<>(chunk.getMetadata());
                enrichedMetaData.put("documentId", documentMetadata.getId().toString());
                enrichedMetaData.put("fileName", documentMetadata.getFileName());
                enrichedMetaData.put("contentType", documentMetadata.getContentType());
                enrichedMetaData.put("chunkIndex", i);

                //this step is very important for implementing document isolation on user level
                enrichedMetaData.put("userId", documentMetadata.getUser().getId().toString());

                //Preserve or calculate page number if available
                Object pageNumber = chunk.getMetadata().get("page_number") != null ? chunk.getMetadata().get("page_number") : chunk.getMetadata().get("pageNumber");

                if(pageNumber!=null) {
                    enrichedMetaData.put("pageNumber", pageNumber);
                }

                Document enrichedDoc = new Document(chunk.getText(), enrichedMetaData);
                enrichedChunks.add(enrichedDoc);
            }

            //3. Write chunks and embeddings to PG vector
            LOGGER.info("Writing {} vector chunks to PgVectorStore for document: {}", enrichedChunks.size(), documentMetadata.getFileName());

            vectorStore.add(enrichedChunks);

            //4. Update Document Status to Index
            documentMetadata.setDocStatus(DocStatus.INDEXED);
            documentMetadata.setChunkCount(enrichedChunks.size());
            documentMetadata.setErrorMessage(null);

            documentMetadataRepository.save(documentMetadata);
            LOGGER.info("Successfully indexed document [id={}, name={}, chunks={}]", documentMetadata.getId(), documentMetadata.getFileName(), enrichedChunks.size());

            return enrichedChunks.size();
        } catch(Exception e) {
            LOGGER.error("Failed to ingest document into vector store: {}", documentMetadata.getFileName(), e);
            documentMetadata.setDocStatus(DocStatus.FAILED);
            documentMetadata.setErrorMessage(e.getMessage());
            documentMetadataRepository.save(documentMetadata);
            throw new DocumentProcessingException("Failed to index document: " + e.getMessage(), e);
        }
    }
}
