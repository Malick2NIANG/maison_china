package sn.maisonchine.backend.auth;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import sn.maisonchine.backend.security.Role;

public interface PersonnelRepository extends JpaRepository<Personnel, Long> {

    Optional<Personnel> findByIdentifiantIgnoreCase(String identifiant);

    boolean existsByIdentifiantIgnoreCase(String identifiant);

    long countByRoleAndActifTrue(Role role);

    List<Personnel> findAllByOrderByRoleAscIdentifiantAsc();
}
