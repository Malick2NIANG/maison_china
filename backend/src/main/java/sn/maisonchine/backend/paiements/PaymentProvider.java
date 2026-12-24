package sn.maisonchine.backend.paiements;

import sn.maisonchine.backend.commandes.Enums.MoyenPaiement;

/**
 * Interface neutre de paiement (meme principe que SenYummies) : Wave, Orange
 * Money, Mixx by Yas ou carte, derriere un prestataire a choisir. Le reste du
 * code ne connait que cette interface.
 */
public interface PaymentProvider {

    /** Resultat d'une demande de paiement. confirme = argent recu (sinon : attendre la notification). */
    record Resultat(String reference, boolean confirme, String urlPaiement) {
    }

    String nom();

    Resultat initier(long commandeId, long montant, MoyenPaiement moyen);
}
