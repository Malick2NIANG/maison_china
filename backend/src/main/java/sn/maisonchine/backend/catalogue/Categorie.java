package sn.maisonchine.backend.catalogue;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** Categorie (rayon) d'un domaine : Soins visage, Robes, Telephones... */
@Entity
@Table(name = "categories")
public class Categorie extends ElementCatalogue {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "domaine_id", nullable = false)
    private Domaine domaine;

    public Domaine getDomaine() { return domaine; }
    public void setDomaine(Domaine domaine) { this.domaine = domaine; }

    /** Visible des clients : elle-meme ET son domaine actifs. */
    public boolean estVisible() {
        return getStatut() == StatutCatalogue.ACTIF && domaine.estVisible();
    }

    /** Archivee elle-meme ou via son domaine : on n'y range plus rien. */
    public boolean estArchiveeOuDansArchive() {
        return getStatut() == StatutCatalogue.ARCHIVE || domaine.getStatut() == StatutCatalogue.ARCHIVE;
    }
}
