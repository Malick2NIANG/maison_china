package sn.maisonchine.backend.auth;

import java.security.SecureRandom;

/** Mots de passe temporaires lisibles (sans 0/O, 1/l/I), a changer a la premiere connexion. */
final class MotsDePasseTemporaires {

    private static final String ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
    private static final SecureRandom ALEA = new SecureRandom();

    private MotsDePasseTemporaires() {
    }

    static String generer() {
        StringBuilder sb = new StringBuilder(12);
        for (int i = 0; i < 12; i++) {
            sb.append(ALPHABET.charAt(ALEA.nextInt(ALPHABET.length())));
        }
        return sb.toString();
    }
}
