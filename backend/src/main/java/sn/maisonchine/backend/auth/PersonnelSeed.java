package sn.maisonchine.backend.auth;

import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import sn.maisonchine.backend.security.Role;

/**
 * Comptes de developpement, un par role (APP_AUTH_SEED_ENABLED=true). Crees
 * seulement s'ils n'existent pas et si leur mot de passe est fourni ; jamais
 * en production (VerificationConfigurationProd).
 */
@Component
public class PersonnelSeed implements ApplicationRunner {

    private static final Logger LOG = LoggerFactory.getLogger(PersonnelSeed.class);

    private final PersonnelRepository repository;
    private final PasswordEncoder encodeur;
    private final boolean actif;
    private final Map<Role, String> motsDePasse;

    public PersonnelSeed(PersonnelRepository repository, PasswordEncoder encodeur,
                         @Value("${app.auth.seed.enabled}") boolean actif,
                         @Value("${app.auth.seed.gerant.password}") String gerant,
                         @Value("${app.auth.seed.manager.password}") String manager,
                         @Value("${app.auth.seed.vendeur.password}") String vendeur,
                         @Value("${app.auth.seed.preparation.password}") String preparation,
                         @Value("${app.auth.seed.livreur.password}") String livreur) {
        this.repository = repository;
        this.encodeur = encodeur;
        this.actif = actif;
        this.motsDePasse = Map.of(Role.GERANT, gerant, Role.MANAGER, manager, Role.VENDEUR, vendeur,
                Role.PREPARATION, preparation, Role.LIVREUR, livreur);
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!actif) {
            return;
        }
        motsDePasse.forEach((role, mdp) -> {
            String identifiant = role == Role.GERANT ? "gerante" : role.name().toLowerCase();
            if (mdp == null || mdp.isBlank() || repository.existsByIdentifiantIgnoreCase(identifiant)) {
                return;
            }
            repository.save(new Personnel(identifiant, encodeur.encode(mdp), role, false));
            LOG.info("Compte de developpement cree : {} ({})", identifiant, role);
        });
    }
}
