package sn.maisonchine.backend.commandes;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.criteria.Predicate;
import sn.maisonchine.backend.catalogue.Produit;
import sn.maisonchine.backend.catalogue.ProduitRepository;
import sn.maisonchine.backend.commandes.CommandeDtos.CommandeCreee;
import sn.maisonchine.backend.commandes.CommandeDtos.CommandeSaisie;
import sn.maisonchine.backend.commandes.CommandeDtos.CommandeVue;
import sn.maisonchine.backend.commandes.CommandeDtos.LigneSaisie;
import sn.maisonchine.backend.commandes.CommandeDtos.SuiviVue;
import sn.maisonchine.backend.commandes.Enums.Canal;
import sn.maisonchine.backend.commandes.Enums.ModeCommande;
import sn.maisonchine.backend.commandes.Enums.MoyenPaiement;
import sn.maisonchine.backend.commandes.Enums.StatutCommande;
import sn.maisonchine.backend.commandes.Enums.StatutPaiement;
import sn.maisonchine.backend.commun.AccesInterditException;
import sn.maisonchine.backend.commun.ConflitException;
import sn.maisonchine.backend.commun.Page;
import sn.maisonchine.backend.commun.RequeteInvalideException;
import sn.maisonchine.backend.commun.RessourceIntrouvableException;
import sn.maisonchine.backend.commun.UtilisateurCourant;
import sn.maisonchine.backend.paiements.PaymentProvider;
import sn.maisonchine.backend.security.Role;

/**
 * Commandes. Le panier peut melanger librement des produits de plusieurs
 * domaines : chaque ligne fige son domaine et sa categorie, la commande garde
 * un statut unique. Prix et totaux sont toujours recalcules par le serveur.
 */
@Service
public class CommandeService {

    private final CommandeRepository commandes;
    private final ProduitRepository produits;
    private final PaymentProvider paiement;
    private final long fraisLivraison;

    public CommandeService(CommandeRepository commandes, ProduitRepository produits, PaymentProvider paiement,
                           @Value("${app.livraison.frais}") long fraisLivraison) {
        this.commandes = commandes;
        this.produits = produits;
        this.paiement = paiement;
        this.fraisLivraison = fraisLivraison;
    }

    // --- Creation ---------------------------------------------------------------

    @Transactional
    public CommandeCreee creer(CommandeSaisie s) {
        Role role = UtilisateurCourant.role().orElse(null);
        if (role == Role.PREPARATION || role == Role.LIVREUR) {
            throw new AccesInterditException("ACCESS_DENIED", "Ce rôle ne saisit pas de commande.");
        }
        Canal canal = role == null ? Canal.EN_LIGNE : Canal.COMPTOIR;

        String nom = vide(s.client() == null ? null : s.client().nom());
        String telSaisi = vide(s.client() == null ? null : s.client().telephone());
        String telephone = null;
        if (telSaisi != null) {
            telephone = Telephone.normaliser(telSaisi).orElseThrow(() -> new RequeteInvalideException("TELEPHONE_INVALIDE",
                    "Numéro de téléphone sénégalais invalide (ex : 77 123 45 67).", "client.telephone"));
        }
        if (canal == Canal.EN_LIGNE) {
            if (nom == null) throw new RequeteInvalideException("VALIDATION_ERROR", "Votre nom est obligatoire.", "client.nom");
            if (telephone == null) throw new RequeteInvalideException("VALIDATION_ERROR", "Votre téléphone est obligatoire.", "client.telephone");
            if (!s.moyenPaiement().estEnLigne()) {
                throw new RequeteInvalideException("MOYEN_PAIEMENT_INDISPONIBLE",
                        "Le paiement en espèces se fait uniquement au comptoir.", "moyenPaiement");
            }
        }
        if (s.avecRemiseImmediate()) {
            if (canal != Canal.COMPTOIR) {
                throw new RequeteInvalideException("REMISE_IMMEDIATE_INTERDITE",
                        "La remise immédiate est réservée aux ventes au comptoir.", "remiseImmediate");
            }
            if (s.mode() != ModeCommande.RETRAIT) {
                throw new RequeteInvalideException("REMISE_IMMEDIATE_INTERDITE",
                        "La remise immédiate n'est possible qu'en retrait (client présent en boutique).", "remiseImmediate");
            }
        }
        String adresse = vide(s.adresseLivraison());
        if (s.mode() == ModeCommande.LIVRAISON && adresse == null) {
            throw new RequeteInvalideException("VALIDATION_ERROR", "L'adresse de livraison est obligatoire.", "adresseLivraison");
        }

        String jeton = canal == Canal.EN_LIGNE ? JetonSuivi.generer() : null;
        Commande c = Commande.nouvelle(canal, s.mode(), s.moyenPaiement(), nom, telephone,
                s.mode() == ModeCommande.LIVRAISON ? adresse : null, vide(s.note()),
                s.mode() == ModeCommande.LIVRAISON ? fraisLivraison : 0,
                jeton == null ? null : JetonSuivi.empreinte(jeton), UtilisateurCourant.identifiant().orElse(null));

        int position = 0;
        for (Map.Entry<Long, Integer> e : regrouper(s.lignes()).entrySet()) {
            Produit p = produits.findById(e.getKey()).filter(Produit::estCommandable)
                    .orElseThrow(() -> new ConflitException("PRODUIT_INDISPONIBLE",
                            "Un produit du panier n'est plus disponible (id " + e.getKey() + "). Retirez-le pour continuer.",
                            "lignes"));
            c.ajouterLigne(new LigneCommande(c, position++, p, e.getValue()));
        }
        commandes.saveAndFlush(c);

        // Paiement : especes au comptoir = encaisse tout de suite ; sinon prestataire.
        if (s.moyenPaiement() == MoyenPaiement.ESPECES) {
            c.confirmerPaiement("ESPECES-" + c.getId());
        } else {
            PaymentProvider.Resultat r = paiement.initier(c.getId(), c.getTotal(), s.moyenPaiement());
            if (r.confirme()) {
                c.confirmerPaiement(r.reference());
            }
        }
        if (s.avecRemiseImmediate()) {
            // Remise en main propre seulement si l'argent est recu. Sinon (paiement
            // asynchrone d'un vrai prestataire) : refus, et l'exception annule toute
            // la transaction : aucune commande n'est enregistree.
            if (c.getStatutPaiement() != StatutPaiement.PAYE) {
                throw new ConflitException("PAIEMENT_NON_CONFIRME",
                        "Paiement non confirmé : la remise immédiate est impossible. Encaissez en espèces ou "
                                + "enregistrez une commande classique.", "remiseImmediate");
            }
            c.passerA(StatutCommande.RETIREE, UtilisateurCourant.identifiant().orElseThrow(), role);
        }
        commandes.saveAndFlush(c);
        return new CommandeCreee(SuiviVue.de(c), jeton);
    }

    /** Fusionne les lignes d'un meme produit ; 50 articles maximum par produit. */
    private static Map<Long, Integer> regrouper(List<LigneSaisie> lignes) {
        Map<Long, Integer> r = new LinkedHashMap<>();
        lignes.forEach(l -> r.merge(l.produitId(), l.quantite(), Integer::sum));
        r.forEach((id, q) -> {
            if (q > 50) throw new RequeteInvalideException("VALIDATION_ERROR", "Quantité maximale : 50 par produit.", "lignes");
        });
        return r;
    }

    // --- Suivi client -----------------------------------------------------------

    @Transactional(readOnly = true)
    public SuiviVue suivre(Long id, String jeton) {
        Commande c = commandes.findById(id).filter(x -> JetonSuivi.correspond(jeton, x.getJetonSuiviEmpreinte()))
                // Meme reponse pour "inexistante" et "mauvais jeton" : on ne revele pas quels numeros existent.
                .orElseThrow(() -> new RessourceIntrouvableException("Commande introuvable"));
        return SuiviVue.de(c);
    }

    // --- Personnel --------------------------------------------------------------

    public record FiltreCommandes(StatutCommande statut, ModeCommande mode, Canal canal, boolean mesLivraisons,
                                  int page, int taille) {
    }

    @Transactional(readOnly = true)
    public Page<CommandeVue> lister(FiltreCommandes f) {
        Role role = UtilisateurCourant.role().orElseThrow();
        String moi = UtilisateurCourant.identifiant().orElseThrow();
        Specification<Commande> spec = (root, query, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (f.statut() != null) p.add(cb.equal(root.get("statut"), f.statut()));
            if (f.mode() != null) p.add(cb.equal(root.get("mode"), f.mode()));
            if (f.canal() != null) p.add(cb.equal(root.get("canal"), f.canal()));
            if (f.mesLivraisons()) p.add(cb.equal(root.get("livreur"), moi));
            return cb.and(p.toArray(Predicate[]::new));
        };
        int taille = Math.min(Math.max(f.taille(), 1), 100);
        var r = commandes.findAll(spec, PageRequest.of(Math.max(f.page(), 0), taille, Sort.by("creeLe").descending().and(Sort.by("id").descending())));
        return Page.de(r, c -> CommandeVue.de(c, role));
    }

    @Transactional(readOnly = true)
    public CommandeVue lire(Long id) {
        return CommandeVue.de(trouver(id), UtilisateurCourant.role().orElseThrow());
    }

    @Transactional
    public CommandeVue changerStatut(Long id, StatutCommande cible) {
        Role role = UtilisateurCourant.role().orElseThrow();
        String moi = UtilisateurCourant.identifiant().orElseThrow();
        Commande c = trouver(id);
        if (!TransitionsCommande.autorisee(c.getStatut(), cible, role, c.getMode())) {
            throw new TransitionInterditeException("Passage " + c.getStatut() + " -> " + cible
                    + " non autorisé pour le rôle " + role + " (commande en " + c.getMode() + ").");
        }
        if (cible == StatutCommande.EN_LIVRAISON) {
            c.setLivreur(moi);
        }
        if (cible == StatutCommande.LIVREE && !moi.equalsIgnoreCase(c.getLivreur())) {
            throw new AccesInterditException("LIVRAISON_D_UN_AUTRE", "Cette livraison a été prise en charge par un autre livreur.");
        }
        if (cible == StatutCommande.ANNULEE && c.getStatut() == StatutCommande.PAYEE) {
            c.setRemboursementASignaler(true);
        }
        c.passerA(cible, moi, role);
        return CommandeVue.de(commandes.saveAndFlush(c), role);
    }

    private Commande trouver(Long id) {
        return commandes.findById(id).orElseThrow(() -> new RessourceIntrouvableException("Commande introuvable"));
    }

    private static String vide(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
