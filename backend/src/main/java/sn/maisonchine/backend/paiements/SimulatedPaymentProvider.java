package sn.maisonchine.backend.paiements;

import java.util.UUID;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import sn.maisonchine.backend.commandes.Enums.MoyenPaiement;

/**
 * PAIEMENT SIMULE (developpement / demonstration) : confirme immediatement,
 * aucun argent reel. Interdit en profil prod (VerificationConfigurationProd).
 */
@Component
@ConditionalOnProperty(name = "app.paiement.prestataire", havingValue = "simule", matchIfMissing = true)
public class SimulatedPaymentProvider implements PaymentProvider {

    @Override
    public String nom() {
        return "simule";
    }

    @Override
    public Resultat initier(long commandeId, long montant, MoyenPaiement moyen) {
        return new Resultat("SIMULE-" + moyen + "-" + UUID.randomUUID(), true, null);
    }
}
