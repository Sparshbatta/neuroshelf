package io.github.sparshbatta.neuroshelf.dto;

public record LoginResponse(
        String accessToken,
        UserDto userDto
) {
}
