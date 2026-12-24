package sn.maisonchine.backend.commun;

/** Action refusee pour ce role ou cet utilisateur : HTTP 403 {code, message}. */
public class AccesInterditException extends RuntimeException {

    private final String code;

    public AccesInterditException(String code, String message) {
        super(message);
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}
