package sn.maisonchine.backend.catalogue;

/**
 * Cycle de vie commun aux domaines, categories et produits.
 * ACTIF : visible des clients (si ses parents le sont aussi).
 * INACTIF : masque temporairement (saison, reassort...), toujours dans les listes du back-office.
 * ARCHIVE : retire du catalogue, conserve en base (historique des commandes), restaurable.
 */
public enum StatutCatalogue {
    ACTIF, INACTIF, ARCHIVE
}
