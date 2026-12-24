package sn.maisonchine.backend.commandes;

import static sn.maisonchine.backend.commandes.Enums.StatutCommande.ANNULEE;
import static sn.maisonchine.backend.commandes.Enums.StatutCommande.CREEE;
import static sn.maisonchine.backend.commandes.Enums.StatutCommande.EN_LIVRAISON;
import static sn.maisonchine.backend.commandes.Enums.StatutCommande.EN_PREPARATION;
import static sn.maisonchine.backend.commandes.Enums.StatutCommande.LIVREE;
import static sn.maisonchine.backend.commandes.Enums.StatutCommande.PAYEE;
import static sn.maisonchine.backend.commandes.Enums.StatutCommande.PRETE;
import static sn.maisonchine.backend.commandes.Enums.StatutCommande.RETIREE;
import static sn.maisonchine.backend.security.Role.GERANT;
import static sn.maisonchine.backend.security.Role.LIVREUR;
import static sn.maisonchine.backend.security.Role.MANAGER;
import static sn.maisonchine.backend.security.Role.PREPARATION;
import static sn.maisonchine.backend.security.Role.VENDEUR;

import java.util.List;
import java.util.Set;

import sn.maisonchine.backend.commandes.Enums.ModeCommande;
import sn.maisonchine.backend.commandes.Enums.StatutCommande;
import sn.maisonchine.backend.security.Role;

/**
 * Table des transitions manuelles (PATCH /commandes/{id}/statut), reprise de
 * SenYummies (CUISINE -> PREPARATION). Le serveur la revalide toujours.
 * CREEE -> PAYEE n'y figure pas : seul le paiement confirme la commande.
 *
 * | De             | Vers           | Role(s)          | Mode      |
 * |----------------|----------------|------------------|-----------|
 * | PAYEE          | EN_PREPARATION | PREPARATION      | -         |
 * | EN_PREPARATION | PRETE          | PREPARATION      | -         |
 * | PRETE          | EN_LIVRAISON   | LIVREUR          | LIVRAISON |
 * | EN_LIVRAISON   | LIVREE         | LIVREUR (le sien)| LIVRAISON |
 * | PRETE          | RETIREE        | VENDEUR          | RETRAIT   |
 * | CREEE          | ANNULEE        | MANAGER, GERANT  | -         |
 * | PAYEE          | ANNULEE        | MANAGER, GERANT  | -         |
 *
 * La commande garde UN statut global, meme si son panier melange plusieurs
 * domaines : un seul commerce, une seule equipe de preparation, un seul colis.
 */
public final class TransitionsCommande {

    public record Transition(StatutCommande de, StatutCommande vers, Set<Role> roles, ModeCommande mode) {

        boolean sApplique(StatutCommande depuis, StatutCommande cible, Role role, ModeCommande modeCommande) {
            return de == depuis && vers == cible && roles.contains(role) && (mode == null || mode == modeCommande);
        }
    }

    public static final List<Transition> TABLE = List.of(
            new Transition(PAYEE, EN_PREPARATION, Set.of(PREPARATION), null),
            new Transition(EN_PREPARATION, PRETE, Set.of(PREPARATION), null),
            new Transition(PRETE, EN_LIVRAISON, Set.of(LIVREUR), ModeCommande.LIVRAISON),
            new Transition(EN_LIVRAISON, LIVREE, Set.of(LIVREUR), ModeCommande.LIVRAISON),
            new Transition(PRETE, RETIREE, Set.of(VENDEUR), ModeCommande.RETRAIT),
            new Transition(CREEE, ANNULEE, Set.of(MANAGER, GERANT), null),
            new Transition(PAYEE, ANNULEE, Set.of(MANAGER, GERANT), null));

    private TransitionsCommande() {
    }

    public static boolean autorisee(StatutCommande depuis, StatutCommande cible, Role role, ModeCommande mode) {
        return TABLE.stream().anyMatch(t -> t.sApplique(depuis, cible, role, mode));
    }

    /** Statuts que ce role peut appliquer depuis l'etat courant (boutons a afficher). */
    public static List<StatutCommande> possibles(StatutCommande depuis, Role role, ModeCommande mode) {
        return TABLE.stream().filter(t -> t.sApplique(depuis, t.vers(), role, mode)).map(Transition::vers).toList();
    }
}
