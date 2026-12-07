package com.refira.dashboard.security.filter;

import com.refira.dashboard.security.jwt.JwtService;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.dashboard.user.entity.User;
import com.refira.dashboard.user.entity.UserStatus;
import com.refira.dashboard.user.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Optional;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(JwtService jwtService, UserRepository userRepository) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7).trim();
            Optional<AuthenticatedUser> parsed = jwtService.parseAccessToken(token);
            if (parsed.isPresent()) {
                AuthenticatedUser principal = parsed.get();
                // Always verify user is still ACTIVE in DB (instant revocation for deactivated staff/users)
                Optional<User> dbUser = userRepository.findById(principal.userId());
                if (dbUser.isPresent() && dbUser.get().getStatus() == UserStatus.ACTIVE) {
                    var auth = new UsernamePasswordAuthenticationToken(principal, null, principal.authorities());
                    SecurityContextHolder.getContext().setAuthentication(auth);
                }
            }
        }
        chain.doFilter(request, response);
    }
}
