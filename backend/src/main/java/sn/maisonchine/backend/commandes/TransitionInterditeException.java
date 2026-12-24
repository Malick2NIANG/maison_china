package sn.maisonchine.backend.commandes;

/** Transition absente de la table pour ce role / ce mode : HTTP 403 TRANSITION_INTERDITE. */
public class TransitionInterditeException extends RuntimeException {

    public TransitionInterditeException(String message) {
        super(message);
    }
}
