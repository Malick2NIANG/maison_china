package sn.maisonchine.backend.security;

import java.nio.charset.StandardCharsets;
import java.util.Date;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

/** Emission et verification des JWT du personnel (HS256, sujet = identifiant, claim role). */
@Service
public class JwtService {

    private final SecretKey cle;
    private final long expirationMs;

    public JwtService(@Value("${app.jwt.secret}") String secret, @Value("${app.jwt.expiration-ms}") long expirationMs) {
        this.cle = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs;
    }

    public String generer(String identifiant, Role role) {
        Date maintenant = new Date();
        return Jwts.builder()
                .subject(identifiant)
                .claim("role", role.name())
                .issuedAt(maintenant)
                .expiration(new Date(maintenant.getTime() + expirationMs))
                .signWith(cle)
                .compact();
    }

    public Claims lire(String jeton) {
        return Jwts.parser().verifyWith(cle).build().parseSignedClaims(jeton).getPayload();
    }
}
