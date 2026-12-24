package sn.maisonchine.backend.auth;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import sn.maisonchine.backend.auth.AuthDtos.CompteAvecMotDePasseTemporaire;
import sn.maisonchine.backend.auth.AuthDtos.PersonnelCreation;
import sn.maisonchine.backend.auth.AuthDtos.PersonnelModification;
import sn.maisonchine.backend.auth.AuthDtos.PersonnelVue;

@RestController
@RequestMapping("/personnel")
@PreAuthorize("hasAnyRole('GERANT', 'MANAGER')")
@Tag(name = "Personnel", description = "Comptes du personnel (Gérante et Manager).")
public class PersonnelController {

    private final PersonnelService service;

    public PersonnelController(PersonnelService service) {
        this.service = service;
    }

    @GetMapping
    public List<PersonnelVue> lister() {
        return service.lister();
    }

    @GetMapping("/{id}")
    public PersonnelVue lire(@PathVariable Long id) {
        return service.lire(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Créer un compte (mot de passe temporaire renvoyé une seule fois)")
    public CompteAvecMotDePasseTemporaire creer(@Valid @RequestBody PersonnelCreation c) {
        return service.creer(c);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifier un compte (identité, rôle, actif/inactif)")
    public PersonnelVue modifier(@PathVariable Long id, @Valid @RequestBody PersonnelModification m) {
        return service.modifier(id, m);
    }

    @PostMapping("/{id}/mot-de-passe-temporaire")
    @Operation(summary = "Réinitialiser le mot de passe (nouveau mot de passe temporaire)")
    public CompteAvecMotDePasseTemporaire reinitialiser(@PathVariable Long id) {
        return service.reinitialiserMotDePasse(id);
    }
}
