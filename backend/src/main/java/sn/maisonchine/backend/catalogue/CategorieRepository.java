package sn.maisonchine.backend.catalogue;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CategorieRepository extends JpaRepository<Categorie, Long> {

    /** Categories dont le statut ET celui du domaine sont dans les listes donnees, domaine optionnel. */
    @Query("""
            select c from Categorie c join fetch c.domaine d
            where c.statut in :statuts and d.statut in :statutsDomaine
              and (:domaineId is null or d.id = :domaineId)
            order by d.position, d.nom, c.position, c.nom
            """)
    List<Categorie> rechercher(@Param("statuts") Collection<StatutCatalogue> statuts,
                               @Param("statutsDomaine") Collection<StatutCatalogue> statutsDomaine,
                               @Param("domaineId") Long domaineId);

    boolean existsByDomaineIdAndNom(Long domaineId, String nom);

    boolean existsByDomaineIdAndNomAndIdNot(Long domaineId, String nom, Long id);
}
