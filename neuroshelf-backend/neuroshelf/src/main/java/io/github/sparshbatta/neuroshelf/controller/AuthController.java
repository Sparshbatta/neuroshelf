package io.github.sparshbatta.neuroshelf.controller;

import io.github.sparshbatta.neuroshelf.dto.*;
import io.github.sparshbatta.neuroshelf.entity.User;
import io.github.sparshbatta.neuroshelf.repository.UserRepository;
import io.github.sparshbatta.neuroshelf.service.CustomUserDetails;
import io.github.sparshbatta.neuroshelf.service.JwtService;
import io.github.sparshbatta.neuroshelf.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.modelmapper.ModelMapper;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final UserService userService;

    private final AuthenticationManager authenticationManager;

    private final UserRepository userRepository;

    private final ModelMapper modelMapper;

    private final JwtService jwtService;

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @RequestBody LoginRequest loginRequest
    ) {
        //TODO
        //Authenticate and return the token and user
        Authentication authentication = new UsernamePasswordAuthenticationToken(loginRequest.username(), loginRequest.password());
        Authentication authenticated = authenticationManager.authenticate(authentication);

        User user = userRepository.findByUsername(loginRequest.username()).orElseThrow(()->new UsernameNotFoundException("User not found"));


        //generate token
        String token = jwtService.generateToken(new CustomUserDetails(user));

        LoginResponse loginResponse = new LoginResponse(token, modelMapper.map(user, UserDto.class));

        return ResponseEntity.ok(loginResponse);
    }

    @PostMapping("/register")
    public ResponseEntity<UserDto> register(
           @Valid @RequestBody RegisterUserRequest registerUserRequest
    ) {
        UserDto userDto = userService.registerUser(registerUserRequest);
        return ResponseEntity.status(HttpStatus.CREATED).body(userDto);
    }
}
