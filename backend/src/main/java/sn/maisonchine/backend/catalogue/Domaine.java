package sn.maisonchine.backend.catalogue;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Grand domaine de produits (Cosmetique, Habillement, Electronique...), cree par la Gerante. */
@Entity
@Table(name = "domaines")
public class Domaine extends ElementCatalogue {

    /** Visible des clients. */
    public boolean estVisible() {
        return getStatut() == StatutCatalogue.ACTIF;
    }
}
