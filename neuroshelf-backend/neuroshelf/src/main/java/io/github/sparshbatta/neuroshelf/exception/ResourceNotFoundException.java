package io.github.sparshbatta.neuroshelf.exception;

public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String message) {
        super(message);
    }

    public ResourceNotFoundException() {
        super("Resource that you are looking for cannot be found!");
    }

    public ResourceNotFoundException(String message, Throwable cause) {
        super(message, cause);
    }
}
