package sn.maisonchine.backend.catalogue;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

public interface ProduitRepository extends JpaRepository<Produit, Long>, JpaSpecificationExecutor<Produit> {

    /** Nombre de produits visibles par categorie visible : [categorieId, nombre]. */
    @Query("""
            select p.categorie.id, count(p) from Produit p
            where p.statut = sn.maisonchine.backend.catalogue.StatutCatalogue.ACTIF
            group by p.categorie.id
            """)
    List<Object[]> compterActifsParCategorie();
}
