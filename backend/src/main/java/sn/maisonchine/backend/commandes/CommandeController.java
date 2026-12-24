package sn.maisonchine.backend.commandes;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import sn.maisonchine.backend.commandes.CommandeDtos.CommandeCreee;
import sn.maisonchine.backend.commandes.CommandeDtos.CommandeSaisie;
import sn.maisonchine.backend.commandes.CommandeDtos.CommandeVue;
import sn.maisonchine.backend.commandes.CommandeDtos.StatutCommandeSaisie;
import sn.maisonchine.backend.commandes.CommandeDtos.SuiviVue;
import sn.maisonchine.backend.commandes.CommandeService.FiltreCommandes;
import sn.maisonchine.backend.commandes.Enums.Canal;
import sn.maisonchine.backend.commandes.Enums.ModeCommande;
import sn.maisonchine.backend.commandes.Enums.StatutCommande;
import sn.maisonchine.backend.commun.Page;

@RestController
@RequestMapping("/commandes")
@Tag(name = "Commandes")
public class CommandeController {

    private final CommandeService service;

    public CommandeController(CommandeService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Créer une commande : invité (Plateforme Client, sans jeton) ou comptoir (Vendeur/Manager/Gérante)")
    public CommandeCreee creer(@Valid @RequestBody CommandeSaisie s) {
        return service.creer(s);
    }

    @GetMapping("/{id}/suivi")
    @Operation(summary = "Suivi client avec le jeton reçu à la création (en-tête X-Jeton-Suivi)")
    public SuiviVue suivre(@PathVariable Long id, @RequestHeader("X-Jeton-Suivi") String jeton) {
        return service.suivre(id, jeton);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('GERANT', 'MANAGER', 'VENDEUR', 'PREPARATION', 'LIVREUR')")
    @Operation(summary = "Lister les commandes (personnel), filtres statut/mode/canal, mesLivraisons pour le Livreur")
    public Page<CommandeVue> lister(@RequestParam(required = false) StatutCommande statut,
                                    @RequestParam(required = false) ModeCommande mode,
                                    @RequestParam(required = false) Canal canal,
                                    @RequestParam(defaultValue = "false") boolean mesLivraisons,
                                    @RequestParam(defaultValue = "0") int page,
                                    @RequestParam(defaultValue = "50") int taille) {
        return service.lister(new FiltreCommandes(statut, mode, canal, mesLivraisons, page, taille));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('GERANT', 'MANAGER', 'VENDEUR', 'PREPARATION', 'LIVREUR')")
    public CommandeVue lire(@PathVariable Long id) {
        return service.lire(id);
    }

    @PatchMapping("/{id}/statut")
    @PreAuthorize("hasAnyRole('GERANT', 'MANAGER', 'VENDEUR', 'PREPARATION', 'LIVREUR')")
    @Operation(summary = "Faire avancer une commande (table des transitions par rôle)")
    public CommandeVue changerStatut(@PathVariable Long id, @Valid @RequestBody StatutCommandeSaisie s) {
        return service.changerStatut(id, s.statut());
    }
}
