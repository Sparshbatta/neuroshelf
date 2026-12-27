package io.github.sparshbatta.neuroshelf.service;

import io.github.sparshbatta.neuroshelf.entity.User;
import io.github.sparshbatta.neuroshelf.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {

        //this must be our own implementation

        Optional<User> user = userRepository.findByUsername(username);

        return new CustomUserDetails(
                user.orElseThrow(()-> new UsernameNotFoundException("Invalid username or password"))
        );
    }
}
