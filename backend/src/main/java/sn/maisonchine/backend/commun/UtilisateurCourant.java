package sn.maisonchine.backend.commun;

import java.util.Arrays;
import java.util.Optional;

import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import sn.maisonchine.backend.security.Role;

/** Membre du personnel authentifie (JWT) ou visiteur anonyme (Plateforme Client). */
public final class UtilisateurCourant {

    private UtilisateurCourant() {
    }

    private static Optional<Authentication> authentification() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken) {
            return Optional.empty();
        }
        return Optional.of(auth);
    }

    public static Optional<String> identifiant() {
        return authentification().map(Authentication::getName);
    }

    public static Optional<Role> role() {
        return authentification().flatMap(auth -> auth.getAuthorities().stream()
                .map(a -> a.getAuthority())
                .filter(a -> a.startsWith("ROLE_"))
                .map(a -> a.substring(5))
                .flatMap(nom -> Arrays.stream(Role.values()).filter(r -> r.name().equals(nom)))
                .findFirst());
    }

    /** La Gerante voit aussi ce qui est inactif ou archive dans le catalogue. */
    public static boolean estGerant() {
        return role().filter(r -> r == Role.GERANT).isPresent();
    }
}
