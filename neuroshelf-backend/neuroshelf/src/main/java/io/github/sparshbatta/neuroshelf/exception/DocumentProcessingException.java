package io.github.sparshbatta.neuroshelf.exception;

public class DocumentProcessingException extends RuntimeException {
    public DocumentProcessingException(String message) {
        super(message);
    }

    public DocumentProcessingException() {
        super("Error in processing the documents!");
    }

    public DocumentProcessingException(String message, Throwable cause) {
        super(message, cause);
    }
}
