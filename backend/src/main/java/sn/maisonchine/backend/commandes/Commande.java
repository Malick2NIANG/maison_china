package sn.maisonchine.backend.commandes;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import sn.maisonchine.backend.commandes.Enums.Canal;
import sn.maisonchine.backend.commandes.Enums.ModeCommande;
import sn.maisonchine.backend.commandes.Enums.MoyenPaiement;
import sn.maisonchine.backend.commandes.Enums.StatutCommande;
import sn.maisonchine.backend.commandes.Enums.StatutPaiement;
import sn.maisonchine.backend.security.Role;

/** Commande (panier valide). L'id sert de numero affiche (sequentiel, a partir de 1001). */
@Entity
@Table(name = "commandes")
public class Commande {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING) @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 10) private Canal canal;

    @Enumerated(EnumType.STRING) @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 10) private ModeCommande mode;

    @Enumerated(EnumType.STRING) @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 16) private StatutCommande statut;

    @Enumerated(EnumType.STRING) @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "moyen_paiement", nullable = false, length = 15) private MoyenPaiement moyenPaiement;

    @Enumerated(EnumType.STRING) @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "statut_paiement", nullable = false, length = 12) private StatutPaiement statutPaiement;

    @Column(name = "reference_paiement", length = 100) private String referencePaiement;
    @Column(name = "client_nom", length = 120) private String clientNom;
    @Column(name = "client_telephone", length = 16) private String clientTelephone;
    @Column(name = "adresse_livraison", length = 200) private String adresseLivraison;
    @Column(length = 300) private String note;

    @Column(name = "sous_total", nullable = false) private long sousTotal;
    @Column(name = "frais_livraison", nullable = false) private long fraisLivraison;
    @Column(nullable = false) private long total;

    /** Livreur qui a pris la commande en charge (PRETE -> EN_LIVRAISON). */
    @Column(length = 50) private String livreur;

    @Column(name = "remboursement_a_signaler", nullable = false) private boolean remboursementASignaler;

    /** Empreinte SHA-256 du jeton de suivi (le jeton lui-meme n'est jamais stocke). */
    @Column(name = "jeton_suivi_empreinte", length = 64) private String jetonSuiviEmpreinte;

    @Column(name = "cree_par", length = 50) private String creePar;

    @Version private long version;
    @Column(name = "cree_le", nullable = false) private Instant creeLe;
    @Column(name = "modifie_le", nullable = false) private Instant modifieLe;

    @OneToMany(mappedBy = "commande", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position")
    private List<LigneCommande> lignes = new ArrayList<>();

    @OneToMany(mappedBy = "commande", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("horodatage, id")
    private List<ChangementStatut> historique = new ArrayList<>();

    protected Commande() {
    }

    public static Commande nouvelle(Canal canal, ModeCommande mode, MoyenPaiement moyen, String clientNom,
                                    String clientTelephone, String adresse, String note, long fraisLivraison,
                                    String jetonEmpreinte, String creePar) {
        Commande c = new Commande();
        c.canal = canal;
        c.mode = mode;
        c.moyenPaiement = moyen;
        c.statutPaiement = StatutPaiement.EN_ATTENTE;
        c.clientNom = clientNom;
        c.clientTelephone = clientTelephone;
        c.adresseLivraison = adresse;
        c.note = note;
        c.fraisLivraison = fraisLivraison;
        c.jetonSuiviEmpreinte = jetonEmpreinte;
        c.creePar = creePar;
        c.creeLe = Instant.now();
        c.modifieLe = c.creeLe;
        c.statut = StatutCommande.CREEE;
        c.historique.add(new ChangementStatut(c, StatutCommande.CREEE, c.creeLe, creePar != null ? creePar : "client", null));
        return c;
    }

    public void ajouterLigne(LigneCommande ligne) {
        lignes.add(ligne);
        sousTotal += ligne.getMontant();
        total = sousTotal + fraisLivraison;
    }

    /** Enregistre un changement de statut et sa trace dans l'historique. */
    public void passerA(StatutCommande cible, String acteur, Role role) {
        statut = cible;
        modifieLe = Instant.now();
        historique.add(new ChangementStatut(this, cible, modifieLe, acteur, role));
    }

    public void confirmerPaiement(String reference) {
        statutPaiement = StatutPaiement.PAYE;
        referencePaiement = reference;
        passerA(StatutCommande.PAYEE, "systeme", null);
    }

    public void setLivreur(String livreur) { this.livreur = livreur; }
    public void setRemboursementASignaler(boolean v) { this.remboursementASignaler = v; }

    public Long getId() { return id; }
    public Canal getCanal() { return canal; }
    public ModeCommande getMode() { return mode; }
    public StatutCommande getStatut() { return statut; }
    public MoyenPaiement getMoyenPaiement() { return moyenPaiement; }
    public StatutPaiement getStatutPaiement() { return statutPaiement; }
    public String getReferencePaiement() { return referencePaiement; }
    public String getClientNom() { return clientNom; }
    public String getClientTelephone() { return clientTelephone; }
    public String getAdresseLivraison() { return adresseLivraison; }
    public String getNote() { return note; }
    public long getSousTotal() { return sousTotal; }
    public long getFraisLivraison() { return fraisLivraison; }
    public long getTotal() { return total; }
    public String getLivreur() { return livreur; }
    public boolean isRemboursementASignaler() { return remboursementASignaler; }
    public String getJetonSuiviEmpreinte() { return jetonSuiviEmpreinte; }
    public String getCreePar() { return creePar; }
    public long getVersion() { return version; }
    public Instant getCreeLe() { return creeLe; }
    public Instant getModifieLe() { return modifieLe; }
    public List<LigneCommande> getLignes() { return lignes; }
    public List<ChangementStatut> getHistorique() { return historique; }
}
