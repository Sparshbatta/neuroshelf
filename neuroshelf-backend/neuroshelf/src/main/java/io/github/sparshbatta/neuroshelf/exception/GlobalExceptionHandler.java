package io.github.sparshbatta.neuroshelf.exception;

import io.github.sparshbatta.neuroshelf.dto.CustomApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger LOGGER = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<CustomApiResponse<String>> handleNotFound(ResourceNotFoundException ex) {
        LOGGER.warn("Resource Not Found: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(
                CustomApiResponse.<String>builder()
                        .success(false)
                        .message(ex.getMessage())
                        .data("Resource Not Found")
                        .timestamp(LocalDateTime.now())
                        .build());
    }

    @ExceptionHandler(DocumentUploadException.class)
    public ResponseEntity<CustomApiResponse<String>> handleNotUploaded(DocumentUploadException ex) {
        LOGGER.warn("Document Not Uploaded: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_CONTENT).body(CustomApiResponse.<String>builder().success(false).message(ex.getMessage()).data("Document Not Uploaded").timestamp(LocalDateTime.now()).build());
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<CustomApiResponse<String>> handleMaxUploadSizeExceeded(MaxUploadSizeExceededException ex) {
        LOGGER.warn("File size limit exceeded: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_CONTENT).body(CustomApiResponse.<String>builder().success(false).message(ex.getMessage()).data("Max Upload Size Exceeded").timestamp(LocalDateTime.now()).build());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<CustomApiResponse<Map<String, String>>> handleMethodArgumentNotValid(MethodArgumentNotValidException ex) {

        //key-value pair ---> validation error
        Map<String, String> errors = new HashMap<>();
        for(FieldError error: ex.getBindingResult().getFieldErrors()) {
            errors.put(error.getField(), error.getDefaultMessage());
        }
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(CustomApiResponse.<Map<String, String>>builder().success(false).message(ex.getMessage()).data(errors).timestamp(LocalDateTime.now()).build());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<CustomApiResponse<String>> handleIllegalArgument(IllegalArgumentException ex) {
        LOGGER.warn("Illegal argument: {}", ex.getMessage());

        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(CustomApiResponse.<String>builder().success(false).message(ex.getMessage()).data("Illegal Argument Exception").timestamp(LocalDateTime.now()).build());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<?> handleGeneralException(Exception ex, HttpServletRequest request, HttpServletResponse response) {
        String accept = request.getHeader(HttpHeaders.ACCEPT);
        MediaType contentType = response.getContentType() != null ? MediaType.parseMediaType(response.getContentType()) : null;

        boolean isEventStream = MediaType.TEXT_EVENT_STREAM.includes(contentType) || (accept!=null && accept.contains(MediaType.TEXT_EVENT_STREAM_VALUE));

        if(response.isCommitted() || isEventStream) {
            if(response.isCommitted()) {
                return null;
            }
            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .contentType(MediaType.TEXT_PLAIN)
                    .body("Stream Error: " + ex.getMessage());
        }

        //normal JSON error response
        LOGGER.warn("Exception: {}", ex.getMessage());

        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(CustomApiResponse.<String>builder().success(false).message(ex.getMessage()).data("Illegal Argument Exception").timestamp(LocalDateTime.now()).build());
    }

    @ExceptionHandler(DocumentProcessingException.class)
    public ResponseEntity<CustomApiResponse<String>> handleNotProcessed(DocumentProcessingException ex) {
        LOGGER.warn("Document Not Processed: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_CONTENT).body(CustomApiResponse.<String>builder().success(false).message(ex.getMessage()).data("Document Not Processed").timestamp(LocalDateTime.now()).build());
    }

}
