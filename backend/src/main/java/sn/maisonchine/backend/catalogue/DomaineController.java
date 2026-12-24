package sn.maisonchine.backend.catalogue;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import sn.maisonchine.backend.catalogue.CatalogueDtos.CatalogueVue;
import sn.maisonchine.backend.catalogue.CatalogueDtos.DomaineSaisie;
import sn.maisonchine.backend.catalogue.CatalogueDtos.DomaineVue;
import sn.maisonchine.backend.catalogue.CatalogueDtos.StatutSaisie;

@RestController
@Tag(name = "Catalogue - Domaines")
public class DomaineController {

    private final CatalogueService service;

    public DomaineController(CatalogueService service) {
        this.service = service;
    }

    @GetMapping("/catalogue")
    @Operation(summary = "Arborescence visible : domaines > catégories (+ nombre de produits)")
    public CatalogueVue catalogue() {
        return service.arbre();
    }

    @GetMapping("/domaines")
    @Operation(summary = "Lister les domaines (visibles ; la Gérante voit aussi les inactifs, et les archivés avec inclureArchives)")
    public List<DomaineVue> lister(@RequestParam(defaultValue = "false") boolean inclureArchives) {
        return service.listerDomaines(inclureArchives);
    }

    @GetMapping("/domaines/{id}")
    public DomaineVue lire(@PathVariable Long id) {
        return service.lireDomaine(id);
    }

    @PostMapping("/domaines")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('GERANT')")
    public DomaineVue creer(@Valid @RequestBody DomaineSaisie s) {
        return service.creerDomaine(s);
    }

    @PutMapping("/domaines/{id}")
    @PreAuthorize("hasRole('GERANT')")
    public DomaineVue modifier(@PathVariable Long id, @Valid @RequestBody DomaineSaisie s) {
        return service.modifierDomaine(id, s);
    }

    @PatchMapping("/domaines/{id}/statut")
    @PreAuthorize("hasRole('GERANT')")
    @Operation(summary = "Activer, désactiver ou archiver un domaine (et donc, par visibilité, tout son contenu)")
    public DomaineVue statut(@PathVariable Long id, @Valid @RequestBody StatutSaisie s) {
        return service.changerStatutDomaine(id, s.statut());
    }
}
