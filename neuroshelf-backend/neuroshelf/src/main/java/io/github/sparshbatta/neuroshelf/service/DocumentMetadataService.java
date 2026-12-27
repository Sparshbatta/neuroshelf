package io.github.sparshbatta.neuroshelf.service;

import io.github.sparshbatta.neuroshelf.dto.DocumentMetadataDto;
import io.github.sparshbatta.neuroshelf.dto.DocumentResponseDto;
import io.github.sparshbatta.neuroshelf.entity.DocMeta;
import io.github.sparshbatta.neuroshelf.entity.DocStatus;
import io.github.sparshbatta.neuroshelf.entity.User;
import io.github.sparshbatta.neuroshelf.exception.DocumentProcessingException;
import io.github.sparshbatta.neuroshelf.exception.ResourceNotFoundException;
import io.github.sparshbatta.neuroshelf.repository.DocumentMetadataRepository;
import lombok.RequiredArgsConstructor;
import org.modelmapper.ModelMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.document.Document;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DocumentMetadataService {

    private static final Logger LOGGER = LoggerFactory.getLogger(DocumentMetadataService.class);

    private final DocumentMetadataRepository documentMetadataRepository;
    private final ModelMapper modelMapper;
    private final JdbcTemplate jdbcTemplate;
    private final DocumentIngestionService ingestionService;
    private final FileParserService parserService;

    //method for uploading and parsing the documents
    public DocumentResponseDto uploadAndProcess(MultipartFile file, User user) {
        String fileName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "File";
        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "application/octet-stream";

        //create document metadata here
        //storing the user details with document metadata
        DocMeta documentMetadata = DocMeta
                .builder()
                .fileName(fileName)
                .contentType(contentType)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .docStatus(DocStatus.UPLOADING)
                .fileSize(file.getSize())
                .user(user)
                .build();

        //save the document and metadata
        DocMeta savedDocumentMetadata = documentMetadataRepository.save(documentMetadata);

        try {
            //parse the file
            List<Document> parsedDocuments = parserService.parse(file, fileName, contentType);

            //ingest service
            int chunksCreated = ingestionService.ingest(documentMetadata, parsedDocuments);

            documentMetadata.setChunkCount(chunksCreated);


            return DocumentResponseDto.builder()
                    .id(savedDocumentMetadata.getId())
                    .fileName(fileName)
                    .fileSize(file.getSize())
                    .docStatus(savedDocumentMetadata.getDocStatus())
                    .chunksCreated(chunksCreated)
                    .userId(user.getId())
                    .message("Document successfully processed and indexed")

                    .build();
        } catch(Exception e) {
            LOGGER.error("Failed to process file: {}", fileName, e);
            savedDocumentMetadata.setDocStatus(DocStatus.FAILED);
            savedDocumentMetadata.setErrorMessage(e.getMessage());
            documentMetadataRepository.save(savedDocumentMetadata);
            throw new DocumentProcessingException("Failed to process " + fileName, e);
        }
    }

    //used to get multiple documents (this method is useful for admin)
    public List<DocumentResponseDto> uploadMultipleDocuments(List<MultipartFile> files, User user) {
        List<DocumentResponseDto> responseDtos = new ArrayList<>();

        for(MultipartFile file: files) {
            DocumentResponseDto documentResponseDto = this.uploadAndProcess(file, user);
            responseDtos.add(documentResponseDto);
        }

        return responseDtos;
    }

    public List<DocumentMetadataDto> getAllDocumentsByUser(User user) {
        List<DocMeta> documents = documentMetadataRepository.findByUserOrderByCreatedAtDesc(user);
        return documents.stream().map(docMeta -> modelMapper.map(docMeta, DocumentMetadataDto.class)).toList();
    }

    public List<DocumentMetadataDto> getAllDocuments() {
        List<DocMeta> allDocs = documentMetadataRepository.findAllByOrderByCreatedAtDesc();
        return allDocs.stream()
                .map(docMeta -> modelMapper.map(docMeta, DocumentMetadataDto.class))
                .toList();
    }

    public DocumentMetadataDto getDocumentById(UUID id) {
        DocMeta docMeta = documentMetadataRepository.findById(id).orElseThrow(() ->
           new ResourceNotFoundException("Document with given id not found!"));
        return modelMapper.map(docMeta, DocumentMetadataDto.class);
    }

    //delete the document as well as the vector embeddings stored inside pg vector store
    public void deleteDocumentById(UUID id) {
        DocMeta docMeta = documentMetadataRepository.findById(id).orElseThrow(() ->
                new ResourceNotFoundException("Document with given id not found!"));

        //delete the vector entries using the delete query
        try {
            String deleteVectorsSql = "DELETE FROM db_vector_store WHERE metadata->>'documentId' = ?";
            int deletedCount = jdbcTemplate.update(deleteVectorsSql, id.toString());
            LOGGER.info("Deleted {} vector chunks for document: {}", deletedCount, id.toString());

            documentMetadataRepository.delete(docMeta);
            LOGGER.info("Deleted document metadata for id: {}", id);
        } catch(Exception e) {
            LOGGER.warn("Could not delete vectors from vector_store directly {}", e.getMessage());
            throw e;
        }


    }
}
