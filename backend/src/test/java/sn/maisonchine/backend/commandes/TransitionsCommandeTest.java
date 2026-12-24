package sn.maisonchine.backend.commandes;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static sn.maisonchine.backend.commandes.Enums.ModeCommande.LIVRAISON;
import static sn.maisonchine.backend.commandes.Enums.ModeCommande.RETRAIT;
import static sn.maisonchine.backend.commandes.Enums.StatutCommande.*;
import static sn.maisonchine.backend.security.Role.*;

import java.util.List;

import org.junit.jupiter.api.Test;

class TransitionsCommandeTest {

    @Test
    void parcoursLivraisonComplet() {
        assertTrue(TransitionsCommande.autorisee(PAYEE, EN_PREPARATION, PREPARATION, LIVRAISON));
        assertTrue(TransitionsCommande.autorisee(EN_PREPARATION, PRETE, PREPARATION, LIVRAISON));
        assertTrue(TransitionsCommande.autorisee(PRETE, EN_LIVRAISON, LIVREUR, LIVRAISON));
        assertTrue(TransitionsCommande.autorisee(EN_LIVRAISON, LIVREE, LIVREUR, LIVRAISON));
    }

    @Test
    void parcoursRetrait() {
        assertTrue(TransitionsCommande.autorisee(PRETE, RETIREE, VENDEUR, RETRAIT));
        assertFalse(TransitionsCommande.autorisee(PRETE, EN_LIVRAISON, LIVREUR, RETRAIT));
        assertFalse(TransitionsCommande.autorisee(PRETE, RETIREE, VENDEUR, LIVRAISON));
    }

    @Test
    void seulLePaiementConfirmeUneCommande() {
        for (var role : sn.maisonchine.backend.security.Role.values()) {
            assertFalse(TransitionsCommande.autorisee(CREEE, PAYEE, role, LIVRAISON));
        }
    }

    @Test
    void pasDeSautNiDeRetourArriere() {
        assertFalse(TransitionsCommande.autorisee(PAYEE, PRETE, PREPARATION, LIVRAISON));
        assertFalse(TransitionsCommande.autorisee(PRETE, EN_PREPARATION, PREPARATION, LIVRAISON));
        assertFalse(TransitionsCommande.autorisee(LIVREE, ANNULEE, GERANT, LIVRAISON));
    }

    @Test
    void annulationReserveeAuPilotage() {
        assertTrue(TransitionsCommande.autorisee(PAYEE, ANNULEE, MANAGER, RETRAIT));
        assertTrue(TransitionsCommande.autorisee(CREEE, ANNULEE, GERANT, RETRAIT));
        assertFalse(TransitionsCommande.autorisee(PAYEE, ANNULEE, PREPARATION, RETRAIT));
        assertFalse(TransitionsCommande.autorisee(EN_PREPARATION, ANNULEE, MANAGER, RETRAIT));
    }

    @Test
    void actionsPossiblesParRole() {
        assertEquals(List.of(EN_PREPARATION), TransitionsCommande.possibles(PAYEE, PREPARATION, LIVRAISON));
        assertEquals(List.of(ANNULEE), TransitionsCommande.possibles(PAYEE, MANAGER, LIVRAISON));
        assertEquals(List.of(), TransitionsCommande.possibles(PRETE, VENDEUR, LIVRAISON));
    }
}
