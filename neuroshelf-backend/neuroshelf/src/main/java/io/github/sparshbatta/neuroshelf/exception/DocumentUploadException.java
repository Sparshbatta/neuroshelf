package io.github.sparshbatta.neuroshelf.exception;

public class DocumentUploadException extends RuntimeException {
    public DocumentUploadException(String message) {
        super(message);
    }

    public DocumentUploadException() {
        super("Error in uploading the documents!");
    }

    public DocumentUploadException(String message, Throwable cause) {
        super(message, cause);
    }
}
