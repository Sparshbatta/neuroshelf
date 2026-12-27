package io.github.sparshbatta.neuroshelf.dto;

public record RegisterUserRequest(
        String username,
        String email,
        String password
) {
}
