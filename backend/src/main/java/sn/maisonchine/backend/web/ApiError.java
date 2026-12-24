package sn.maisonchine.backend.web;

import io.swagger.v3.oas.annotations.media.Schema;

/**
 * Format d'erreur standard (meme convention que SenYummies) : un code stable
 * pour le frontend, un message lisible, et le champ concerne le cas echeant.
 */
@Schema(description = "Format d'erreur standard de l'API Maison China.")
public record ApiError(
        @Schema(description = "Code stable a utiliser par le frontend (ex : VALIDATION_ERROR, UNAUTHENTICATED, ACCESS_DENIED)")
        String code,
        @Schema(description = "Message lisible, affichable tel quel")
        String message,
        @Schema(description = "Champ concerne, si applicable", nullable = true)
        String field
) {
    public static ApiError of(String code, String message) {
        return new ApiError(code, message, null);
    }

    public static ApiError of(String code, String message, String field) {
        return new ApiError(code, message, field);
    }
}
