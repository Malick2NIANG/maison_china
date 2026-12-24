package sn.maisonchine.backend.catalogue;

import java.time.Instant;
import java.util.List;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Vues (reponses) et saisies (corps de requete) du catalogue. */
public final class CatalogueDtos {

    private CatalogueDtos() {
    }

    // --- Vues -------------------------------------------------------------------

    public record DomaineVue(Long id, String nom, String description, StatutCatalogue statut, int position,
                             long version, Instant creeLe, Instant modifieLe) {
        static DomaineVue de(Domaine d) {
            return new DomaineVue(d.getId(), d.getNom(), d.getDescription(), d.getStatut(), d.getPosition(),
                    d.getVersion(), d.getCreeLe(), d.getModifieLe());
        }
    }

    public record CategorieVue(Long id, Long domaineId, String domaineNom, String nom, String description,
                               StatutCatalogue statut, int position, long version, Instant creeLe, Instant modifieLe) {
        static CategorieVue de(Categorie c) {
            return new CategorieVue(c.getId(), c.getDomaine().getId(), c.getDomaine().getNom(), c.getNom(),
                    c.getDescription(), c.getStatut(), c.getPosition(), c.getVersion(), c.getCreeLe(), c.getModifieLe());
        }
    }

    public record ProduitVue(Long id, Long categorieId, String categorieNom, Long domaineId, String domaineNom,
                             String nom, String description,
                             @Schema(description = "Prix en F CFA (entier)") long prix,
                             String photoUrl, boolean disponible, StatutCatalogue statut, int position,
                             long version, Instant creeLe, Instant modifieLe) {
        static ProduitVue de(Produit p) {
            Categorie c = p.getCategorie();
            return new ProduitVue(p.getId(), c.getId(), c.getNom(), c.getDomaine().getId(), c.getDomaine().getNom(),
                    p.getNom(), p.getDescription(), p.getPrix(), p.getPhotoUrl(), p.isDisponible(), p.getStatut(),
                    p.getPosition(), p.getVersion(), p.getCreeLe(), p.getModifieLe());
        }
    }

    @Schema(description = "Arborescence visible du catalogue (menu de navigation, rayons de la caisse)")
    public record CatalogueVue(List<DomaineArbre> domaines) {
    }

    public record DomaineArbre(Long id, String nom, String description, List<CategorieArbre> categories) {
    }

    public record CategorieArbre(Long id, String nom, String description, long nombreProduits) {
    }

    // --- Saisies ----------------------------------------------------------------

    private static final String URL_PHOTO = "^(https?://|/)[^\\s<>\"']{1,490}$";

    public record DomaineSaisie(
            @NotBlank(message = "Le nom est obligatoire") @Size(max = 120, message = "120 caractères maximum") String nom,
            @Size(max = 2000, message = "2000 caractères maximum") String description,
            @Min(0) @Max(100000) Integer position,
            @Schema(description = "Version lue avant modification (verrou optimiste). Facultative.") Long version) {
    }

    public record CategorieSaisie(
            @NotNull(message = "Le domaine est obligatoire") Long domaineId,
            @NotBlank(message = "Le nom est obligatoire") @Size(max = 120, message = "120 caractères maximum") String nom,
            @Size(max = 2000, message = "2000 caractères maximum") String description,
            @Min(0) @Max(100000) Integer position,
            Long version) {
    }

    public record ProduitSaisie(
            @NotNull(message = "La catégorie est obligatoire") Long categorieId,
            @NotBlank(message = "Le nom est obligatoire") @Size(max = 120, message = "120 caractères maximum") String nom,
            @Size(max = 2000, message = "2000 caractères maximum") String description,
            @NotNull(message = "Le prix est obligatoire")
            @Min(value = 1, message = "Le prix doit être supérieur à 0")
            @Max(value = 100_000_000, message = "Prix trop élevé")
            @Schema(description = "Prix en F CFA (entier)") Long prix,
            @Pattern(regexp = URL_PHOTO, message = "URL de photo invalide") String photoUrl,
            @Schema(description = "Disponible (vrai par défaut) ou en rupture") Boolean disponible,
            @Min(0) @Max(100000) Integer position,
            Long version) {
    }

    public record StatutSaisie(@NotNull(message = "Le statut est obligatoire") StatutCatalogue statut) {
    }

    public record DisponibiliteSaisie(@NotNull(message = "La disponibilité est obligatoire") Boolean disponible) {
    }
}
