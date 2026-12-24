package sn.maisonchine.backend.commandes;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.RETURNS_DEEP_STUBS;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;

import sn.maisonchine.backend.catalogue.Produit;
import sn.maisonchine.backend.catalogue.ProduitRepository;
import sn.maisonchine.backend.commandes.CommandeDtos.CommandeCreee;
import sn.maisonchine.backend.commandes.CommandeDtos.CommandeSaisie;
import sn.maisonchine.backend.commandes.CommandeDtos.LigneSaisie;
import sn.maisonchine.backend.commandes.Enums.Canal;
import sn.maisonchine.backend.commandes.Enums.ModeCommande;
import sn.maisonchine.backend.commandes.Enums.MoyenPaiement;
import sn.maisonchine.backend.commandes.Enums.StatutCommande;
import sn.maisonchine.backend.commun.ConflitException;
import sn.maisonchine.backend.commun.RequeteInvalideException;
import sn.maisonchine.backend.paiements.PaymentProvider;
import sn.maisonchine.backend.security.Role;

/** Vente au comptoir avec remise immediate (option A, 24/12/2026). */
class CommandeServiceRemiseImmediateTest {

    private final CommandeRepository commandes = mock(CommandeRepository.class);
    private final ProduitRepository produits = mock(ProduitRepository.class);
    private final PaymentProvider paiement = mock(PaymentProvider.class);
    private final CommandeService service = new CommandeService(commandes, produits, paiement, 1500);
    private final AtomicLong ids = new AtomicLong(500);

    @BeforeEach
    void preparer() {
        Produit savon = mock(Produit.class, RETURNS_DEEP_STUBS);
        when(savon.getId()).thenReturn(101L);
        when(savon.getNom()).thenReturn("Savon karité");
        when(savon.getPrix()).thenReturn(2500L);
        when(savon.estCommandable()).thenReturn(true);
        when(savon.getCategorie().getId()).thenReturn(1L);
        when(savon.getCategorie().getNom()).thenReturn("Savons");
        when(savon.getCategorie().getDomaine().getId()).thenReturn(1L);
        when(savon.getCategorie().getDomaine().getNom()).thenReturn("Cosmétique");
        when(produits.findById(101L)).thenReturn(Optional.of(savon));
        when(commandes.saveAndFlush(any())).thenAnswer(inv -> {
            Commande c = inv.getArgument(0);
            if (c.getId() == null) ReflectionTestUtils.setField(c, "id", ids.incrementAndGet());
            return c;
        });
    }

    @AfterEach
    void nettoyer() {
        SecurityContextHolder.clearContext();
    }

    private static void connecte(String identifiant, Role role) {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                identifiant, null, List.of(new SimpleGrantedAuthority("ROLE_" + role.name()))));
    }

    private static CommandeSaisie saisie(ModeCommande mode, MoyenPaiement moyen, Boolean remise) {
        return new CommandeSaisie(mode, moyen, null, mode == ModeCommande.LIVRAISON ? "Pikine, rue 10" : null, null,
                List.of(new LigneSaisie(101L, 2)), remise);
    }

    @Test
    void especesAuComptoir_passeDirectementEnRetiree() {
        connecte("vendeur", Role.VENDEUR);

        CommandeCreee r = service.creer(saisie(ModeCommande.RETRAIT, MoyenPaiement.ESPECES, true));

        assertEquals(Canal.COMPTOIR, r.commande().canal());
        assertEquals(StatutCommande.RETIREE, r.commande().statut());
        assertEquals(5000, r.commande().total());
        assertEquals(List.of(StatutCommande.CREEE, StatutCommande.PAYEE, StatutCommande.RETIREE),
                r.commande().etapes().stream().map(CommandeDtos.EtapeSuivi::statut).toList());
        assertNull(r.jetonSuivi(), "pas de jeton de suivi au comptoir");
        verify(paiement, never()).initier(anyLong(), anyLong(), any());
    }

    @Test
    void mobileMoneyConfirmeDansLaRequete_passeEnRetiree() {
        connecte("vendeur", Role.VENDEUR);
        when(paiement.initier(anyLong(), anyLong(), any())).thenReturn(new PaymentProvider.Resultat("REF-1", true, null));

        CommandeCreee r = service.creer(saisie(ModeCommande.RETRAIT, MoyenPaiement.WAVE, true));

        assertEquals(StatutCommande.RETIREE, r.commande().statut());
    }

    @Test
    void paiementNonConfirme_remiseRefusee() {
        connecte("vendeur", Role.VENDEUR);
        when(paiement.initier(anyLong(), anyLong(), any())).thenReturn(new PaymentProvider.Resultat("REF-2", false, "https://payer"));

        ConflitException e = assertThrows(ConflitException.class,
                () -> service.creer(saisie(ModeCommande.RETRAIT, MoyenPaiement.ORANGE_MONEY, true)));
        assertEquals("PAIEMENT_NON_CONFIRME", e.getCode());
    }

    @Test
    void remiseImmediateEnLivraison_refusee() {
        connecte("vendeur", Role.VENDEUR);

        RequeteInvalideException e = assertThrows(RequeteInvalideException.class,
                () -> service.creer(saisie(ModeCommande.LIVRAISON, MoyenPaiement.ESPECES, true)));
        assertEquals("REMISE_IMMEDIATE_INTERDITE", e.getCode());
        verify(commandes, never()).saveAndFlush(any());
    }

    @Test
    void remiseImmediateEnLigne_refusee() {
        // Visiteur anonyme (Plateforme Client) : canal EN_LIGNE.
        CommandeSaisie s = new CommandeSaisie(ModeCommande.RETRAIT, MoyenPaiement.WAVE,
                new CommandeDtos.ClientSaisie("Awa", "77 123 45 67"), null, null, List.of(new LigneSaisie(101L, 1)), true);

        RequeteInvalideException e = assertThrows(RequeteInvalideException.class, () -> service.creer(s));
        assertEquals("REMISE_IMMEDIATE_INTERDITE", e.getCode());
        verify(commandes, never()).saveAndFlush(any());
    }

    @Test
    void sansRemiseImmediate_comportementInchange() {
        connecte("vendeur", Role.VENDEUR);

        CommandeCreee r = service.creer(saisie(ModeCommande.RETRAIT, MoyenPaiement.ESPECES, null));

        assertEquals(StatutCommande.PAYEE, r.commande().statut());
    }
}
