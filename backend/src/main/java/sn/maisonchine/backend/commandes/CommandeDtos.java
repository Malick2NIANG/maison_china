package sn.maisonchine.backend.commandes;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import sn.maisonchine.backend.commandes.Enums.Canal;
import sn.maisonchine.backend.commandes.Enums.ModeCommande;
import sn.maisonchine.backend.commandes.Enums.MoyenPaiement;
import sn.maisonchine.backend.commandes.Enums.StatutCommande;
import sn.maisonchine.backend.commandes.Enums.StatutPaiement;
import sn.maisonchine.backend.security.Role;

public final class CommandeDtos {

    private CommandeDtos() {
    }

    // --- Saisies ----------------------------------------------------------------

    public record LigneSaisie(
            @NotNull(message = "Le produit est obligatoire") Long produitId,
            @NotNull(message = "La quantité est obligatoire")
            @Min(value = 1, message = "Quantité minimale : 1") @Max(value = 50, message = "Quantité maximale : 50")
            Integer quantite) {
    }

    public record ClientSaisie(
            @Size(max = 120, message = "120 caractères maximum") String nom,
            @Size(max = 20) String telephone) {
    }

    @Schema(description = "Panier validé. Les prix ne sont jamais envoyés : le serveur les relit dans le catalogue.")
    public record CommandeSaisie(
            @NotNull(message = "Le mode (LIVRAISON ou RETRAIT) est obligatoire") ModeCommande mode,
            @NotNull(message = "Le moyen de paiement est obligatoire") MoyenPaiement moyenPaiement,
            @Valid ClientSaisie client,
            @Size(max = 200, message = "200 caractères maximum") String adresseLivraison,
            @Size(max = 300, message = "300 caractères maximum") String note,
            @NotEmpty(message = "Le panier est vide") @Size(max = 50, message = "50 lignes maximum")
            List<@Valid @NotNull LigneSaisie> lignes,
            @Schema(description = "Vente au comptoir remise sur place : canal COMPTOIR et mode RETRAIT uniquement. "
                    + "Si le paiement est confirmé dans la même requête, la commande passe directement en RETIREE "
                    + "(historique CREEE -> PAYEE -> RETIREE) ; sinon la requête est refusée (409 PAIEMENT_NON_CONFIRME) "
                    + "et rien n'est enregistré.", defaultValue = "false")
            Boolean remiseImmediate) {

        public boolean avecRemiseImmediate() {
            return Boolean.TRUE.equals(remiseImmediate);
        }
    }

    public record StatutCommandeSaisie(@NotNull(message = "Le statut est obligatoire") StatutCommande statut) {
    }

    // --- Vues -------------------------------------------------------------------

    public record LigneVue(Long produitId, String nom, Long categorieId, String categorieNom, Long domaineId,
                           String domaineNom, long prixUnitaire, int quantite, long montant) {
        static LigneVue de(LigneCommande l) {
            return new LigneVue(l.getProduitId(), l.getNom(), l.getCategorieId(), l.getCategorieNom(), l.getDomaineId(),
                    l.getDomaineNom(), l.getPrixUnitaire(), l.getQuantite(), l.getMontant());
        }
    }

    @Schema(description = "Récapitulatif par domaine d'un panier multi-domaines (préparation par rayon)")
    public record DomaineCommande(Long domaineId, String domaineNom, int nombreArticles, long sousTotal) {
    }

    public record ChangementVue(StatutCommande statut, Instant horodatage, String acteur, Role role) {
    }

    public record EtapeSuivi(StatutCommande statut, Instant horodatage) {
    }

    @Schema(description = "Vue complète (personnel)")
    public record CommandeVue(Long id, Canal canal, ModeCommande mode, StatutCommande statut,
                              MoyenPaiement moyenPaiement, StatutPaiement statutPaiement,
                              String clientNom, String clientTelephone, String adresseLivraison, String note,
                              List<LigneVue> lignes, List<DomaineCommande> domaines,
                              long sousTotal, long fraisLivraison, long total,
                              String livreur, boolean remboursementASignaler, String creePar,
                              List<ChangementVue> historique,
                              @Schema(description = "Statuts que l'utilisateur connecté peut appliquer maintenant")
                              List<StatutCommande> actionsPossibles,
                              long version, Instant creeLe, Instant modifieLe) {

        static CommandeVue de(Commande c, Role role) {
            return new CommandeVue(c.getId(), c.getCanal(), c.getMode(), c.getStatut(), c.getMoyenPaiement(),
                    c.getStatutPaiement(), c.getClientNom(), c.getClientTelephone(), c.getAdresseLivraison(), c.getNote(),
                    c.getLignes().stream().map(LigneVue::de).toList(), recapitulatifParDomaine(c),
                    c.getSousTotal(), c.getFraisLivraison(), c.getTotal(), c.getLivreur(), c.isRemboursementASignaler(),
                    c.getCreePar(),
                    c.getHistorique().stream().map(h -> new ChangementVue(h.getStatut(), h.getHorodatage(), h.getActeur(), h.getRole())).toList(),
                    role == null ? List.of() : TransitionsCommande.possibles(c.getStatut(), role, c.getMode()),
                    c.getVersion(), c.getCreeLe(), c.getModifieLe());
        }
    }

    @Schema(description = "Vue de suivi client (jeton de suivi) : sans téléphone ni identité du personnel")
    public record SuiviVue(Long id, Canal canal, ModeCommande mode, StatutCommande statut,
                           MoyenPaiement moyenPaiement, StatutPaiement statutPaiement,
                           List<LigneVue> lignes, List<DomaineCommande> domaines,
                           long sousTotal, long fraisLivraison, long total,
                           List<EtapeSuivi> etapes, Instant creeLe) {

        static SuiviVue de(Commande c) {
            return new SuiviVue(c.getId(), c.getCanal(), c.getMode(), c.getStatut(), c.getMoyenPaiement(),
                    c.getStatutPaiement(), c.getLignes().stream().map(LigneVue::de).toList(), recapitulatifParDomaine(c),
                    c.getSousTotal(), c.getFraisLivraison(), c.getTotal(),
                    c.getHistorique().stream().map(h -> new EtapeSuivi(h.getStatut(), h.getHorodatage())).toList(),
                    c.getCreeLe());
        }
    }

    @Schema(description = "Commande créée. jetonSuivi n'est renvoyé qu'ici, une seule fois : le client le garde pour suivre sa commande.")
    public record CommandeCreee(SuiviVue commande, String jetonSuivi) {
    }

    static List<DomaineCommande> recapitulatifParDomaine(Commande c) {
        Map<Long, DomaineCommande> parDomaine = new LinkedHashMap<>();
        for (LigneCommande l : c.getLignes()) {
            parDomaine.merge(l.getDomaineId(),
                    new DomaineCommande(l.getDomaineId(), l.getDomaineNom(), l.getQuantite(), l.getMontant()),
                    (a, b) -> new DomaineCommande(a.domaineId(), a.domaineNom(),
                            a.nombreArticles() + b.nombreArticles(), a.sousTotal() + b.sousTotal()));
        }
        return List.copyOf(parDomaine.values());
    }
}
