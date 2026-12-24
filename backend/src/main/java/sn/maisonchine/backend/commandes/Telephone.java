package sn.maisonchine.backend.commandes;

import java.util.Optional;
import java.util.regex.Pattern;

/** Numero senegalais normalise au format +221XXXXXXXXX (mobile 7x, fixe 33). */
public final class Telephone {

    private static final Pattern NATIONAL = Pattern.compile("^(7[05678]\\d{7}|33\\d{7})$");

    private Telephone() {
    }

    public static Optional<String> normaliser(String saisie) {
        if (saisie == null) {
            return Optional.empty();
        }
        String n = saisie.replaceAll("[\\s.()-]", "");
        if (n.startsWith("+221")) {
            n = n.substring(4);
        } else if (n.startsWith("00221")) {
            n = n.substring(5);
        } else if (n.startsWith("221") && n.length() == 12) {
            n = n.substring(3);
        }
        return NATIONAL.matcher(n).matches() ? Optional.of("+221" + n) : Optional.empty();
    }
}
