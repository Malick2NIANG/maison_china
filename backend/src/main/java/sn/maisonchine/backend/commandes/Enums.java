package sn.maisonchine.backend.commandes;

/** Vocabulaire des commandes (identique au contrat d'API et aux frontends). */
public final class Enums {

    private Enums() {
    }

    /** EN_LIGNE = Plateforme Client (invite) ; COMPTOIR = saisie par le personnel en boutique. */
    public enum Canal { EN_LIGNE, COMPTOIR }

    public enum ModeCommande { LIVRAISON, RETRAIT }

    public enum StatutCommande {
        CREEE, PAYEE, EN_PREPARATION, PRETE, EN_LIVRAISON, LIVREE, RETIREE, ANNULEE;

        public boolean estTerminal() {
            return this == LIVREE || this == RETIREE || this == ANNULEE;
        }
    }

    public enum MoyenPaiement {
        WAVE, ORANGE_MONEY, MIXX_BY_YAS, CARTE, ESPECES;

        public boolean estEnLigne() {
            return this != ESPECES;
        }
    }

    public enum StatutPaiement { EN_ATTENTE, PAYE, ECHOUE }
}
