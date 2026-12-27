package io.github.sparshbatta.neuroshelf.service;

import io.github.sparshbatta.neuroshelf.dto.RegisterUserRequest;
import io.github.sparshbatta.neuroshelf.dto.UserDto;
import io.github.sparshbatta.neuroshelf.entity.Role;
import io.github.sparshbatta.neuroshelf.entity.User;
import io.github.sparshbatta.neuroshelf.repository.UserRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.modelmapper.ModelMapper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final ModelMapper modelMapper;

    public UserDto registerUser(@Valid RegisterUserRequest registerUserRequest) {

        //validation
        if (registerUserRequest.username().isBlank()) {
            throw new IllegalArgumentException("Username cannot be blank");
        }

        //check if user already exists in DB or not
        if (userRepository.existsByUsername(registerUserRequest.username())) {
            throw new IllegalArgumentException("Username already exists");
        }

        User user = new User();
        user.setUsername(registerUserRequest.username());
        user.setEmail(registerUserRequest.email());
        user.setPassword(passwordEncoder.encode(registerUserRequest.password()));
        user.setRole(Role.USER);

        userRepository.save(user);

        return modelMapper.map(user, UserDto.class);
    }
}
