package sn.maisonchine.backend.commandes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import sn.maisonchine.backend.catalogue.Produit;

/**
 * Ligne de commande. Nom, prix, categorie et domaine sont FIGES a la commande :
 * renommer, deplacer ou reprixer un produit plus tard ne modifie jamais une
 * commande passee. Le domaine fige permet de regrouper la preparation par rayon.
 */
@Entity
@Table(name = "lignes_commande")
public class LigneCommande {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "commande_id", nullable = false)
    private Commande commande;

    @Column(nullable = false) private int position;
    @Column(name = "produit_id", nullable = false) private Long produitId;
    @Column(nullable = false, length = 120) private String nom;
    @Column(name = "categorie_id", nullable = false) private Long categorieId;
    @Column(name = "categorie_nom", nullable = false, length = 120) private String categorieNom;
    @Column(name = "domaine_id", nullable = false) private Long domaineId;
    @Column(name = "domaine_nom", nullable = false, length = 120) private String domaineNom;
    @Column(name = "prix_unitaire", nullable = false) private long prixUnitaire;
    @Column(nullable = false) private int quantite;

    protected LigneCommande() {
    }

    public LigneCommande(Commande commande, int position, Produit p, int quantite) {
        this.commande = commande;
        this.position = position;
        this.produitId = p.getId();
        this.nom = p.getNom();
        this.categorieId = p.getCategorie().getId();
        this.categorieNom = p.getCategorie().getNom();
        this.domaineId = p.getCategorie().getDomaine().getId();
        this.domaineNom = p.getCategorie().getDomaine().getNom();
        this.prixUnitaire = p.getPrix();
        this.quantite = quantite;
    }

    public long getMontant() { return prixUnitaire * quantite; }
    public int getPosition() { return position; }
    public Long getProduitId() { return produitId; }
    public String getNom() { return nom; }
    public Long getCategorieId() { return categorieId; }
    public String getCategorieNom() { return categorieNom; }
    public Long getDomaineId() { return domaineId; }
    public String getDomaineNom() { return domaineNom; }
    public long getPrixUnitaire() { return prixUnitaire; }
    public int getQuantite() { return quantite; }
}
