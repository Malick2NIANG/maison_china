package sn.maisonchine.backend.security;

/**
 * Les 5 roles du personnel (cahier des charges 4.2). Un client de la
 * Plateforme Client n'a pas de role : il n'est jamais authentifie (checkout invite).
 */
public enum Role {
    /** Gerante / proprietaire : seule a modifier le catalogue. */
    GERANT,
    /** Pilotage : commandes, chiffre d'affaires, supervision du personnel. */
    MANAGER,
    /** Vente au comptoir, remise des commandes en retrait. */
    VENDEUR,
    /** Preparation des commandes avant remise ou livraison. */
    PREPARATION,
    /** Livraison et confirmation de remise. */
    LIVREUR
}
