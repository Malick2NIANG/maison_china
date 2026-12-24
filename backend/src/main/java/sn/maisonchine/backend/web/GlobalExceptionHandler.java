package sn.maisonchine.backend.web;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.validation.FieldError;
import org.springframework.web.ErrorResponse;
import org.springframework.web.ErrorResponseException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import sn.maisonchine.backend.commandes.TransitionInterditeException;
import sn.maisonchine.backend.commun.AccesInterditException;
import sn.maisonchine.backend.commun.ConflitException;
import sn.maisonchine.backend.commun.RequeteInvalideException;
import sn.maisonchine.backend.commun.RessourceIntrouvableException;

/** Traduit toute exception en {@link ApiError} : les deux frontends traitent les erreurs de facon identique. */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger LOG = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> validation(MethodArgumentNotValidException ex) {
        FieldError fe = ex.getBindingResult().getFieldError();
        return ResponseEntity.badRequest().body(ApiError.of("VALIDATION_ERROR",
                fe != null ? fe.getDefaultMessage() : "Requête invalide", fe != null ? fe.getField() : null));
    }

    @ExceptionHandler(HandlerMethodValidationException.class)
    public ResponseEntity<ApiError> validationParametres(HandlerMethodValidationException ex) {
        return ResponseEntity.badRequest().body(ApiError.of("VALIDATION_ERROR", "Paramètre de requête invalide"));
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ApiError> identifiants(BadCredentialsException ex) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(ApiError.of("INVALID_CREDENTIALS", "Identifiants incorrects"));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiError> accesRefuse(AccessDeniedException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ApiError.of("ACCESS_DENIED", "Accès refusé pour ce rôle"));
    }

    @ExceptionHandler(AccesInterditException.class)
    public ResponseEntity<ApiError> accesInterdit(AccesInterditException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ApiError.of(ex.getCode(), ex.getMessage()));
    }

    @ExceptionHandler(TransitionInterditeException.class)
    public ResponseEntity<ApiError> transition(TransitionInterditeException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ApiError.of("TRANSITION_INTERDITE", ex.getMessage()));
    }

    @ExceptionHandler(ConflitException.class)
    public ResponseEntity<ApiError> conflit(ConflitException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(ApiError.of(ex.getCode(), ex.getMessage(), ex.getChamp()));
    }

    @ExceptionHandler(RessourceIntrouvableException.class)
    public ResponseEntity<ApiError> introuvable(RessourceIntrouvableException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiError.of("NOT_FOUND", ex.getMessage()));
    }

    @ExceptionHandler(RequeteInvalideException.class)
    public ResponseEntity<ApiError> requeteInvalide(RequeteInvalideException ex) {
        return ResponseEntity.badRequest().body(ApiError.of(ex.getCode(), ex.getMessage(), ex.getChamp()));
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    public ResponseEntity<ApiError> verrouOptimiste(OptimisticLockingFailureException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(ApiError.of("VERSION_CONFLICT",
                "Cette fiche a été modifiée entre-temps. Rechargez-la avant d'enregistrer."));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiError> integrite(DataIntegrityViolationException ex) {
        LOG.warn("Contrainte de base violee : {}", ex.getMostSpecificCause().getClass().getSimpleName());
        return ResponseEntity.status(HttpStatus.CONFLICT).body(ApiError.of("CONFLIT_DONNEES",
                "Opération impossible : elle entre en conflit avec des données existantes."));
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiError> tropVolumineux(MaxUploadSizeExceededException ex) {
        return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE)
                .body(ApiError.of("PAYLOAD_TOO_LARGE", "Fichier trop volumineux (2 Mo maximum)."));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiError> corpsIllisible(HttpMessageNotReadableException ex) {
        return ResponseEntity.badRequest().body(ApiError.of("INVALID_BODY", "Corps de requête illisible ou mal formé"));
    }

    @ExceptionHandler(ErrorResponseException.class)
    public ResponseEntity<ApiError> framework(ErrorResponseException ex) {
        return reponsePourStatut(ex.getStatusCode());
    }

    @ExceptionHandler({
            NoResourceFoundException.class,
            HttpRequestMethodNotSupportedException.class,
            HttpMediaTypeNotSupportedException.class,
            MissingServletRequestParameterException.class,
            MissingRequestHeaderException.class,
            MissingServletRequestPartException.class,
            MethodArgumentTypeMismatchException.class
    })
    public ResponseEntity<ApiError> requeteMvc(Exception ex) {
        HttpStatusCode statut = ex instanceof ErrorResponse er ? er.getStatusCode() : HttpStatus.BAD_REQUEST;
        return reponsePourStatut(statut);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> generique(Exception ex) {
        LOG.error("Erreur inattendue", ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ApiError.of("INTERNAL_ERROR", "Une erreur inattendue est survenue"));
    }

    static ResponseEntity<ApiError> reponsePourStatut(HttpStatusCode statut) {
        String code = switch (statut.value()) {
            case 404 -> "NOT_FOUND";
            case 405 -> "METHOD_NOT_ALLOWED";
            case 413 -> "PAYLOAD_TOO_LARGE";
            case 415 -> "UNSUPPORTED_MEDIA_TYPE";
            default -> statut.is4xxClientError() ? "REQUEST_ERROR" : "INTERNAL_ERROR";
        };
        String message = switch (statut.value()) {
            case 404 -> "Ressource introuvable";
            case 405 -> "Méthode HTTP non autorisée sur cette ressource";
            case 413 -> "Contenu trop volumineux";
            case 415 -> "Type de contenu non pris en charge";
            default -> statut.is4xxClientError() ? "Requête invalide" : "Une erreur inattendue est survenue";
        };
        return ResponseEntity.status(statut).body(ApiError.of(code, message));
    }
}
