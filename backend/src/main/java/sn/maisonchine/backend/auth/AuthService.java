package sn.maisonchine.backend.auth;

import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import sn.maisonchine.backend.auth.AuthDtos.ConnexionReponse;
import sn.maisonchine.backend.commun.RequeteInvalideException;
import sn.maisonchine.backend.security.JwtService;

@Service
public class AuthService {

    private final PersonnelRepository repository;
    private final PasswordEncoder encodeur;
    private final JwtService jwtService;
    private volatile String hashFactice;

    public AuthService(PersonnelRepository repository, PasswordEncoder encodeur, JwtService jwtService) {
        this.repository = repository;
        this.encodeur = encodeur;
        this.jwtService = jwtService;
    }

    public ConnexionReponse connecter(String identifiant, String motDePasse) {
        Personnel p = compteVerifie(identifiant, motDePasse);
        if (p.isDoitChangerMotDePasse()) {
            return new ConnexionReponse(null, p.getIdentifiant(), p.getRole(), true);
        }
        return session(p);
    }

    @Transactional
    public ConnexionReponse remplacerMotDePasseTemporaire(String identifiant, String temporaire, String nouveau) {
        Personnel p = compteVerifie(identifiant, temporaire);
        if (!p.isDoitChangerMotDePasse()) {
            throw new BadCredentialsException("Identifiants incorrects");
        }
        if (encodeur.matches(nouveau, p.getMotDePasseHash())) {
            throw new RequeteInvalideException("MOT_DE_PASSE_IDENTIQUE",
                    "Choisissez un mot de passe différent du mot de passe temporaire.", "nouveauMotDePasse");
        }
        p.setMotDePasseHash(encodeur.encode(nouveau));
        p.setDoitChangerMotDePasse(false);
        return session(p);
    }

    /**
     * Le mot de passe est toujours verifie par BCrypt, meme pour un identifiant
     * inconnu (hash factice) : le temps de reponse ne revele pas quels comptes existent.
     */
    private Personnel compteVerifie(String identifiant, String motDePasse) {
        Personnel p = repository.findByIdentifiantIgnoreCase(identifiant.trim()).filter(Personnel::isActif).orElse(null);
        boolean ok = encodeur.matches(motDePasse, p != null ? p.getMotDePasseHash() : hashFactice());
        if (p == null || !ok) {
            throw new BadCredentialsException("Identifiants incorrects");
        }
        return p;
    }

    private String hashFactice() {
        String h = hashFactice;
        if (h == null) {
            h = encodeur.encode(MotsDePasseTemporaires.generer());
            hashFactice = h;
        }
        return h;
    }

    private ConnexionReponse session(Personnel p) {
        return new ConnexionReponse(jwtService.generer(p.getIdentifiant(), p.getRole()), p.getIdentifiant(), p.getRole(), false);
    }
}
