package sn.maisonchine.backend.catalogue;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import sn.maisonchine.backend.catalogue.CatalogueDtos.DisponibiliteSaisie;
import sn.maisonchine.backend.catalogue.CatalogueDtos.ProduitSaisie;
import sn.maisonchine.backend.catalogue.CatalogueDtos.ProduitVue;
import sn.maisonchine.backend.catalogue.CatalogueDtos.StatutSaisie;
import sn.maisonchine.backend.catalogue.CatalogueService.FiltreProduits;
import sn.maisonchine.backend.commun.Page;

@RestController
@RequestMapping("/produits")
@Tag(name = "Catalogue - Produits")
public class ProduitController {

    private final CatalogueService service;

    public ProduitController(CatalogueService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Rechercher / filtrer les produits (domaine, catégorie, prix, disponibilité, texte), paginé")
    public Page<ProduitVue> rechercher(@RequestParam(required = false) String q,
                                       @RequestParam(required = false) Long domaineId,
                                       @RequestParam(required = false) Long categorieId,
                                       @RequestParam(required = false) Long prixMin,
                                       @RequestParam(required = false) Long prixMax,
                                       @RequestParam(required = false) Boolean disponible,
                                       @RequestParam(defaultValue = "false") boolean inclureArchives,
                                       @RequestParam(required = false) String tri,
                                       @RequestParam(defaultValue = "0") int page,
                                       @RequestParam(defaultValue = "24") int taille) {
        return service.rechercherProduits(new FiltreProduits(q, domaineId, categorieId, prixMin, prixMax,
                disponible, inclureArchives, tri, page, taille));
    }

    @GetMapping("/{id}")
    public ProduitVue lire(@PathVariable Long id) {
        return service.lireProduit(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('GERANT')")
    public ProduitVue creer(@Valid @RequestBody ProduitSaisie s) {
        return service.creerProduit(s);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('GERANT')")
    public ProduitVue modifier(@PathVariable Long id, @Valid @RequestBody ProduitSaisie s) {
        return service.modifierProduit(id, s);
    }

    @PatchMapping("/{id}/statut")
    @PreAuthorize("hasRole('GERANT')")
    public ProduitVue statut(@PathVariable Long id, @Valid @RequestBody StatutSaisie s) {
        return service.changerStatutProduit(id, s.statut());
    }

    @PatchMapping("/{id}/disponibilite")
    @PreAuthorize("hasAnyRole('GERANT', 'VENDEUR')")
    @Operation(summary = "Marquer disponible ou en rupture (Gérante, ou Vendeur qui constate la rupture au comptoir)")
    public ProduitVue disponibilite(@PathVariable Long id, @Valid @RequestBody DisponibiliteSaisie s) {
        return service.changerDisponibilite(id, s.disponible());
    }
}
