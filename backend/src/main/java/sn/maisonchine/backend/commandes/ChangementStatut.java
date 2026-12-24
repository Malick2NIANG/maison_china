package sn.maisonchine.backend.commandes;

import java.time.Instant;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import sn.maisonchine.backend.commandes.Enums.StatutCommande;
import sn.maisonchine.backend.security.Role;

/** Historique : qui a fait passer la commande a quel statut, et quand. */
@Entity
@Table(name = "historique_statuts_commande")
public class ChangementStatut {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "commande_id", nullable = false)
    private Commande commande;

    @Enumerated(EnumType.STRING) @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 16) private StatutCommande statut;

    @Column(nullable = false) private Instant horodatage;

    /** Identifiant du membre du personnel, "client" ou "systeme" (paiement). */
    @Column(nullable = false, length = 50) private String acteur;

    @Enumerated(EnumType.STRING) @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(length = 20) private Role role;

    protected ChangementStatut() {
    }

    ChangementStatut(Commande commande, StatutCommande statut, Instant horodatage, String acteur, Role role) {
        this.commande = commande;
        this.statut = statut;
        this.horodatage = horodatage;
        this.acteur = acteur;
        this.role = role;
    }

    public StatutCommande getStatut() { return statut; }
    public Instant getHorodatage() { return horodatage; }
    public String getActeur() { return acteur; }
    public Role getRole() { return role; }
}
