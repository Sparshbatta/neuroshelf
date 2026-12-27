package io.github.sparshbatta.neuroshelf.controller;

import io.github.sparshbatta.neuroshelf.dto.CustomApiResponse;
import io.github.sparshbatta.neuroshelf.dto.DocumentMetadataDto;
import io.github.sparshbatta.neuroshelf.dto.DocumentResponseDto;
import io.github.sparshbatta.neuroshelf.entity.User;
import io.github.sparshbatta.neuroshelf.service.DocumentMetadataService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/documents")
@Tag(name = "Document Operations", description = "Endpoints utilized for uploading, managing and monitoring documents")
@RequiredArgsConstructor
public class DocumentController {

    private final DocumentMetadataService documentService;

    private final Logger LOGGER = LoggerFactory.getLogger(DocumentController.class);

    @PostMapping(value="/upload", consumes= MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(
            summary = "Upload, parse and index a document (PDF, TXT, DOCX, CSV, MD) as part of your knowledge base",
            description = "This endpoint is used to upload, parse and index documents."
    )
    public ResponseEntity<CustomApiResponse<DocumentResponseDto>> uploadDocuments
            (@RequestParam("file") MultipartFile file, Authentication authentication) {

        LOGGER.info("Document upload started");

        User user = (User) authentication.getPrincipal();
//        LOGGER.info("USERNAME: {},PASSWORD: {}, EMAIL: {}", user.getUsername(), user.getPassword(), user.getEmail());
        //process the files
        DocumentResponseDto documentResponseDto = this.documentService.uploadAndProcess(file, user);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(CustomApiResponse.<DocumentResponseDto>builder()
                        .success(true)
                        .data(documentResponseDto)
                        .timestamp(LocalDateTime.now())
                        .message("Documents uploaded and indexed successfully")
                        .build()
                );
    }

    //API to upload multiple documents
    @PostMapping(value="/upload-multiple", consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(
            summary = "Upload and index multiple documents/files simultaneously",
            description = "This API endpoint is used to upload and index multiple documents/files."
    )
    public ResponseEntity<CustomApiResponse<List<DocumentResponseDto>>> uploadMultipleDocuments(@RequestParam("files") List<MultipartFile> files, Authentication authentication) {
        User user = (User) authentication.getPrincipal();
        List<DocumentResponseDto> responseDto = documentService.uploadMultipleDocuments(files, user);


        return ResponseEntity.status(HttpStatus.CREATED)
                .body(CustomApiResponse.<List<DocumentResponseDto>>
                        builder()
                        .message("Document uploaded successfully")
                        .success(true)
                        .timestamp(LocalDateTime.now())
                        .data(responseDto)
                        .build());
    }

    //list all uploaded documents of logged-in user
    @GetMapping("/user")
    @Operation(summary = "List all the uploaded documents and their indexing status for the current user")
    public ResponseEntity<CustomApiResponse<List<DocumentMetadataDto>>> getAllUploadedDocumentsOfLoggedInUser(Authentication authentication) {
        User user = (User) authentication.getPrincipal();
        List<DocumentMetadataDto> documents = documentService.getAllDocumentsByUser(user);
        return ResponseEntity.ok(
                CustomApiResponse.<List<DocumentMetadataDto>>builder()
                        .message("Documents Retrieved successfully")
                        .success(true)
                        .timestamp(LocalDateTime.now())
                        .data(documents)
                        .build()
        );
    }

    //list all uploaded documents (only to be used by admin)
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping
    @Operation(summary = "List all the uploaded documents and their indexing status")
    public ResponseEntity<CustomApiResponse<List<DocumentMetadataDto>>> getAllUploadedDocuments() {
        List<DocumentMetadataDto> documents = documentService.getAllDocuments();
        return ResponseEntity.ok(
                CustomApiResponse.<List<DocumentMetadataDto>>builder()
                        .message("Documents Retrieved successfully")
                        .success(true)
                        .timestamp(LocalDateTime.now())
                        .data(documents)
                        .build()
        );
    }

    @GetMapping("/{id}")
    @Operation(summary="Get metadata of a specific document/file by ID")
    public ResponseEntity<CustomApiResponse<DocumentMetadataDto>> getDocumentById(@PathVariable UUID id) {
        DocumentMetadataDto document = documentService.getDocumentById(id);
        return ResponseEntity.ok(CustomApiResponse.<DocumentMetadataDto>builder()
                .message("Document Metadata Retrieved successfully")
                .success(true)
                .timestamp(LocalDateTime.now())
                .data(document)
                .build());
    }

    @DeleteMapping("/{id}")
    @Operation(summary="Remove a document and purge its vector embeddings from the vector store")
    public ResponseEntity<CustomApiResponse<Void>> deleteDocument(@PathVariable UUID id) {
        documentService.deleteDocumentById(id);
        return ResponseEntity.ok(CustomApiResponse.<Void>builder()
                .message("Document and its vector embeddings purged successfully")
                .success(true)
                .timestamp(LocalDateTime.now())
                .data(null)
                .build());
    }

}
