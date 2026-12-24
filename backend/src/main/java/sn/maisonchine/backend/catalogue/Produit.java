package sn.maisonchine.backend.catalogue;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * Fiche produit. Une variante (taille, couleur, parfum) = une fiche separee au
 * MVP (cahier des charges, section 5). Prix en F CFA entiers.
 */
@Entity
@Table(name = "produits")
public class Produit extends ElementCatalogue {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "categorie_id", nullable = false)
    private Categorie categorie;

    @Column(nullable = false)
    private long prix;

    @Column(name = "photo_url", length = 500)
    private String photoUrl;

    /** Disponible / rupture (pas de quantite en stock au MVP). */
    @Column(nullable = false)
    private boolean disponible = true;

    public Categorie getCategorie() { return categorie; }
    public long getPrix() { return prix; }
    public String getPhotoUrl() { return photoUrl; }
    public boolean isDisponible() { return disponible; }

    public void setCategorie(Categorie categorie) { this.categorie = categorie; }
    public void setPrix(long prix) { this.prix = prix; }
    public void setPhotoUrl(String photoUrl) { this.photoUrl = photoUrl; }
    public void setDisponible(boolean disponible) { this.disponible = disponible; }

    /** Visible des clients : produit, categorie et domaine actifs (une rupture reste visible, marquee). */
    public boolean estVisible() {
        return getStatut() == StatutCatalogue.ACTIF && categorie.estVisible();
    }

    /** Commandable : visible ET disponible. */
    public boolean estCommandable() {
        return estVisible() && disponible;
    }
}
