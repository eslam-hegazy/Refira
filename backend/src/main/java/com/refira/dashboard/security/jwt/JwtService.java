package com.refira.dashboard.security.jwt;

import com.refira.dashboard.config.AppProperties;
import com.refira.dashboard.security.Role;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;
import java.util.Optional;

@Service
public class JwtService {

    private final SecretKey key;
    private final long accessExpirationMinutes;

    public JwtService(AppProperties props) {
        byte[] secretBytes = props.jwt().secret().getBytes(StandardCharsets.UTF_8);
        if (secretBytes.length < 32) {
            throw new IllegalStateException("JWT secret must be at least 32 bytes");
        }
        this.key = Keys.hmacShaKeyFor(secretBytes);
        this.accessExpirationMinutes = props.jwt().accessExpirationMinutes();
    }

    public String generateAccessToken(AuthenticatedUser user) {
        Instant now = Instant.now();
        Instant exp = now.plus(accessExpirationMinutes, ChronoUnit.MINUTES);
        var builder = Jwts.builder()
                .subject(String.valueOf(user.userId()))
                .claim("email", user.email())
                .claim("role", user.role().name())
                .issuedAt(Date.from(now))
                .expiration(Date.from(exp));
        if (user.clinicId() != null) {
            builder.claim("clinicId", user.clinicId());
        }
        return builder.signWith(key).compact();
    }

    public Optional<AuthenticatedUser> parseAccessToken(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            Long userId = Long.valueOf(claims.getSubject());
            String email = claims.get("email", String.class);
            Role role = Role.valueOf(claims.get("role", String.class));
            Number clinicNum = claims.get("clinicId", Number.class);
            Long clinicId = clinicNum != null ? clinicNum.longValue() : null;
            return Optional.of(new AuthenticatedUser(userId, email, role, clinicId));
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }
}
