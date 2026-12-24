package sn.maisonchine.backend.commandes;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

/** Jeton de suivi d'une commande invite : 256 bits aleatoires, seule l'empreinte SHA-256 est stockee. */
final class JetonSuivi {

    private static final SecureRandom ALEA = new SecureRandom();

    private JetonSuivi() {
    }

    static String generer() {
        byte[] octets = new byte[32];
        ALEA.nextBytes(octets);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(octets);
    }

    static String empreinte(String jeton) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(jeton.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Comparaison en temps constant. */
    static boolean correspond(String jeton, String empreinteStockee) {
        if (jeton == null || jeton.isBlank() || empreinteStockee == null) {
            return false;
        }
        return MessageDigest.isEqual(empreinte(jeton).getBytes(StandardCharsets.US_ASCII),
                empreinteStockee.getBytes(StandardCharsets.US_ASCII));
    }
}
