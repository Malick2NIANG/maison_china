package sn.maisonchine.backend.catalogue;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface DomaineRepository extends JpaRepository<Domaine, Long> {

    List<Domaine> findByStatutInOrderByPositionAscNomAsc(Collection<StatutCatalogue> statuts);

    boolean existsByNom(String nom);

    boolean existsByNomAndIdNot(String nom, Long id);
}
