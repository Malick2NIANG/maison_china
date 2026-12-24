package sn.maisonchine.backend.auth;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import sn.maisonchine.backend.auth.AuthDtos.ConnexionReponse;
import sn.maisonchine.backend.auth.AuthDtos.ConnexionRequete;
import sn.maisonchine.backend.auth.AuthDtos.PersonnelVue;
import sn.maisonchine.backend.auth.AuthDtos.PremiereConnexionRequete;
import sn.maisonchine.backend.commun.RessourceIntrouvableException;
import sn.maisonchine.backend.commun.UtilisateurCourant;

@RestController
@RequestMapping("/auth")
@Tag(name = "Authentification", description = "Connexion du personnel (Maison Chine Manager). La Plateforme Client n'est jamais authentifiée.")
public class AuthController {

    private final AuthService authService;
    private final PersonnelRepository repository;

    public AuthController(AuthService authService, PersonnelRepository repository) {
        this.authService = authService;
        this.repository = repository;
    }

    @PostMapping("/login")
    @Operation(summary = "Connexion du personnel")
    public ConnexionReponse login(@Valid @RequestBody ConnexionRequete r) {
        return authService.connecter(r.identifiant(), r.motDePasse());
    }

    @PostMapping("/first-login-password")
    @Operation(summary = "Remplacer le mot de passe temporaire puis ouvrir la session")
    public ConnexionReponse premiereConnexion(@Valid @RequestBody PremiereConnexionRequete r) {
        return authService.remplacerMotDePasseTemporaire(r.identifiant(), r.motDePasseTemporaire(), r.nouveauMotDePasse());
    }

    @GetMapping("/me")
    @Operation(summary = "Compte connecté")
    public PersonnelVue moi() {
        String id = UtilisateurCourant.identifiant().orElseThrow();
        return repository.findByIdentifiantIgnoreCase(id).map(PersonnelVue::de)
                .orElseThrow(() -> new RessourceIntrouvableException("Compte introuvable"));
    }
}
