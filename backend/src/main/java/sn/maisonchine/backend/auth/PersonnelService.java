package sn.maisonchine.backend.auth;

import java.util.List;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import sn.maisonchine.backend.auth.AuthDtos.CompteAvecMotDePasseTemporaire;
import sn.maisonchine.backend.auth.AuthDtos.PersonnelCreation;
import sn.maisonchine.backend.auth.AuthDtos.PersonnelModification;
import sn.maisonchine.backend.auth.AuthDtos.PersonnelVue;
import sn.maisonchine.backend.commun.AccesInterditException;
import sn.maisonchine.backend.commun.ConflitException;
import sn.maisonchine.backend.commun.RessourceIntrouvableException;
import sn.maisonchine.backend.commun.UtilisateurCourant;
import sn.maisonchine.backend.security.Role;

/**
 * Comptes du personnel. Gerante et Manager gerent les comptes ; un Manager ne
 * peut ni creer, ni modifier, ni promouvoir un compte GERANT. Personne ne peut
 * se desactiver soi-meme, et il reste toujours au moins une Gerante active.
 */
@Service
public class PersonnelService {

    private final PersonnelRepository repository;
    private final PasswordEncoder encodeur;

    public PersonnelService(PersonnelRepository repository, PasswordEncoder encodeur) {
        this.repository = repository;
        this.encodeur = encodeur;
    }

    @Transactional(readOnly = true)
    public List<PersonnelVue> lister() {
        return repository.findAllByOrderByRoleAscIdentifiantAsc().stream().map(PersonnelVue::de).toList();
    }

    @Transactional(readOnly = true)
    public PersonnelVue lire(Long id) {
        return PersonnelVue.de(trouver(id));
    }

    @Transactional
    public CompteAvecMotDePasseTemporaire creer(PersonnelCreation c) {
        verifierDroitSurRole(c.role());
        if (repository.existsByIdentifiantIgnoreCase(c.identifiant())) {
            throw new ConflitException("IDENTIFIANT_DEJA_UTILISE", "Cet identifiant est déjà utilisé.");
        }
        String temporaire = MotsDePasseTemporaires.generer();
        Personnel p = new Personnel(c.identifiant().trim(), encodeur.encode(temporaire), c.role(), true);
        p.setPrenom(c.prenom());
        p.setNom(c.nom());
        p.setTelephone(c.telephone());
        return new CompteAvecMotDePasseTemporaire(PersonnelVue.de(repository.save(p)), temporaire);
    }

    @Transactional
    public PersonnelVue modifier(Long id, PersonnelModification m) {
        Personnel p = trouver(id);
        verifierDroitSurRole(p.getRole());
        verifierDroitSurRole(m.role());
        boolean soiMeme = UtilisateurCourant.identifiant().map(p.getIdentifiant()::equalsIgnoreCase).orElse(false);
        if (soiMeme && (!m.actif() || m.role() != p.getRole())) {
            throw new ConflitException("MODIFICATION_SOI_MEME", "Vous ne pouvez ni vous désactiver ni changer votre propre rôle.");
        }
        boolean retireUneGerante = p.getRole() == Role.GERANT && p.isActif() && (!m.actif() || m.role() != Role.GERANT);
        if (retireUneGerante && repository.countByRoleAndActifTrue(Role.GERANT) <= 1) {
            throw new ConflitException("DERNIERE_GERANTE", "Il doit toujours rester au moins un compte Gérante actif.");
        }
        p.setPrenom(m.prenom());
        p.setNom(m.nom());
        p.setTelephone(m.telephone());
        p.setRole(m.role());
        p.setActif(m.actif());
        return PersonnelVue.de(repository.saveAndFlush(p));
    }

    @Transactional
    public CompteAvecMotDePasseTemporaire reinitialiserMotDePasse(Long id) {
        Personnel p = trouver(id);
        verifierDroitSurRole(p.getRole());
        String temporaire = MotsDePasseTemporaires.generer();
        p.setMotDePasseHash(encodeur.encode(temporaire));
        p.setDoitChangerMotDePasse(true);
        return new CompteAvecMotDePasseTemporaire(PersonnelVue.de(repository.saveAndFlush(p)), temporaire);
    }

    private void verifierDroitSurRole(Role cible) {
        if (cible == Role.GERANT && !UtilisateurCourant.estGerant()) {
            throw new AccesInterditException("ACCESS_DENIED", "Seule la Gérante peut gérer un compte Gérante.");
        }
    }

    private Personnel trouver(Long id) {
        return repository.findById(id).orElseThrow(() -> new RessourceIntrouvableException("Compte introuvable"));
    }
}
