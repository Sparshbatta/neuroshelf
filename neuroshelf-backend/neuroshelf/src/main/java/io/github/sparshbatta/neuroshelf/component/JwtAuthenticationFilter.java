package io.github.sparshbatta.neuroshelf.component;

import io.github.sparshbatta.neuroshelf.entity.User;
import io.github.sparshbatta.neuroshelf.repository.UserRepository;
import io.github.sparshbatta.neuroshelf.service.CustomUserDetails;
import io.github.sparshbatta.neuroshelf.service.CustomUserDetailsService;
import io.github.sparshbatta.neuroshelf.service.JwtService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private final JwtService jwtService;

    private final CustomUserDetailsService userDetailsService;

    private final UserRepository userRepository;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain) throws ServletException, IOException {
        //logic to implement validations
        String authHeader = request.getHeader("Authorization");
        if(authHeader==null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(7); //the first 6 positions are owned by "Bearer "
        String username;

        //set security context with auth token
        try {
            username = jwtService.extractUsername(token);
            if(username==null || !jwtService.isTokenValid(token, userDetailsService.loadUserByUsername(username))) {
                filterChain.doFilter(request, response);
                return;
            }

            User user = userRepository.findByUsername(username).orElseThrow(()->new UsernameNotFoundException("User Not Found"));
            var authentication = new UsernamePasswordAuthenticationToken(user, null, new CustomUserDetails(user).getAuthorities());

            authentication.setDetails(
                    new WebAuthenticationDetailsSource().buildDetails(request)
            );

            SecurityContextHolder.getContext().setAuthentication(authentication); //set the authentication context at this point

        } catch(Exception e) {
            filterChain.doFilter(request, response);
            e.printStackTrace();
            return;
        }

        filterChain.doFilter(request, response); //one of the most important lines, if you forgot it, then validation will not work
    }
}
