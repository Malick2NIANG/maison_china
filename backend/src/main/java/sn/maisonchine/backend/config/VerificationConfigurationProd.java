package sn.maisonchine.backend.config;

import java.nio.charset.StandardCharsets;

import org.springframework.beans.factory.annotation.Value;
import jakarta.annotation.PostConstruct;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/** En profil prod, refuse de demarrer avec une configuration de developpement. */
@Component
@Profile("prod")
public class VerificationConfigurationProd {

    static final String SECRET_PAR_DEFAUT = "changez-moi-avec-une-chaine-longue-et-aleatoire-en-production";

    @Value("${app.jwt.secret}") private String secret;
    @Value("${app.auth.seed.enabled}") private boolean seed;
    @Value("${app.paiement.prestataire}") private String prestataire;

    @PostConstruct
    public void verifier() {
        if (secret.equals(SECRET_PAR_DEFAUT) || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("APP_JWT_SECRET doit etre fourni (32 octets minimum) en production");
        }
        if (seed) {
            throw new IllegalStateException("APP_AUTH_SEED_ENABLED doit etre false en production");
        }
        if ("simule".equals(prestataire)) {
            throw new IllegalStateException("Le paiement simule est interdit en production");
        }
    }
}
