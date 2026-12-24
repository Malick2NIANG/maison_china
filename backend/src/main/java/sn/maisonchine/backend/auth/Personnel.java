package sn.maisonchine.backend.auth;

import java.time.Instant;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import sn.maisonchine.backend.security.Role;

/** Compte du personnel de Maison China (back-office). */
@Entity
@Table(name = "personnel")
public class Personnel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String identifiant;

    @Column(length = 60) private String prenom;
    @Column(length = 60) private String nom;
    @Column(length = 16) private String telephone;

    @Column(name = "mot_de_passe_hash", nullable = false)
    private String motDePasseHash;

    // VARCHAR plutot qu'un ENUM natif MySQL : ajouter un role ne casse pas les bases existantes.
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private Role role;

    @Column(nullable = false) private boolean actif = true;
    @Column(name = "doit_changer_mot_de_passe", nullable = false) private boolean doitChangerMotDePasse;

    @Version private long version;
    @Column(name = "cree_le", nullable = false) private Instant creeLe;
    @Column(name = "modifie_le", nullable = false) private Instant modifieLe;

    protected Personnel() {
    }

    public Personnel(String identifiant, String motDePasseHash, Role role, boolean doitChangerMotDePasse) {
        this.identifiant = identifiant;
        this.motDePasseHash = motDePasseHash;
        this.role = role;
        this.doitChangerMotDePasse = doitChangerMotDePasse;
    }

    @PrePersist
    void avantCreation() {
        creeLe = Instant.now();
        modifieLe = creeLe;
    }

    @PreUpdate
    void avantModification() {
        modifieLe = Instant.now();
    }

    public Long getId() { return id; }
    public String getIdentifiant() { return identifiant; }
    public String getPrenom() { return prenom; }
    public String getNom() { return nom; }
    public String getTelephone() { return telephone; }
    public String getMotDePasseHash() { return motDePasseHash; }
    public Role getRole() { return role; }
    public boolean isActif() { return actif; }
    public boolean isDoitChangerMotDePasse() { return doitChangerMotDePasse; }
    public long getVersion() { return version; }
    public Instant getCreeLe() { return creeLe; }

    public void setPrenom(String prenom) { this.prenom = prenom; }
    public void setNom(String nom) { this.nom = nom; }
    public void setTelephone(String telephone) { this.telephone = telephone; }
    public void setMotDePasseHash(String h) { this.motDePasseHash = h; }
    public void setRole(Role role) { this.role = role; }
    public void setActif(boolean actif) { this.actif = actif; }
    public void setDoitChangerMotDePasse(boolean v) { this.doitChangerMotDePasse = v; }
}
