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
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import sn.maisonchine.backend.catalogue.CatalogueDtos.CategorieSaisie;
import sn.maisonchine.backend.catalogue.CatalogueDtos.CategorieVue;
import sn.maisonchine.backend.catalogue.CatalogueDtos.StatutSaisie;

@RestController
@RequestMapping("/categories")
@Tag(name = "Catalogue - Catégories")
public class CategorieController {

    private final CatalogueService service;

    public CategorieController(CatalogueService service) {
        this.service = service;
    }

    @GetMapping
    public List<CategorieVue> lister(@RequestParam(required = false) Long domaineId,
                                     @RequestParam(defaultValue = "false") boolean inclureArchives) {
        return service.listerCategories(domaineId, inclureArchives);
    }

    @GetMapping("/{id}")
    public CategorieVue lire(@PathVariable Long id) {
        return service.lireCategorie(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('GERANT')")
    public CategorieVue creer(@Valid @RequestBody CategorieSaisie s) {
        return service.creerCategorie(s);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('GERANT')")
    public CategorieVue modifier(@PathVariable Long id, @Valid @RequestBody CategorieSaisie s) {
        return service.modifierCategorie(id, s);
    }

    @PatchMapping("/{id}/statut")
    @PreAuthorize("hasRole('GERANT')")
    public CategorieVue statut(@PathVariable Long id, @Valid @RequestBody StatutSaisie s) {
        return service.changerStatutCategorie(id, s.statut());
    }
}
