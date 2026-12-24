package sn.maisonchine.backend.commun;

/** Regle metier ou etat incompatible avec la demande : HTTP 409 {code, message, field}. */
public class ConflitException extends RuntimeException {

    private final String code;
    private final String champ;

    public ConflitException(String code, String message) {
        this(code, message, null);
    }

    public ConflitException(String code, String message, String champ) {
        super(message);
        this.code = code;
        this.champ = champ;
    }

    public String getCode() {
        return code;
    }

    public String getChamp() {
        return champ;
    }
}
