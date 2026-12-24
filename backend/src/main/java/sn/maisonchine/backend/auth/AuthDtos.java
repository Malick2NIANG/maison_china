package sn.maisonchine.backend.auth;

import java.time.Instant;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import sn.maisonchine.backend.security.Role;

/** Corps de requete et reponses de l'authentification et des comptes du personnel. */
public final class AuthDtos {

    private AuthDtos() {
    }

    public record ConnexionRequete(
            @NotBlank(message = "L'identifiant est obligatoire") String identifiant,
            @NotBlank(message = "Le mot de passe est obligatoire") String motDePasse) {
    }

    public record PremiereConnexionRequete(
            @NotBlank(message = "L'identifiant est obligatoire") String identifiant,
            @NotBlank(message = "Le mot de passe temporaire est obligatoire") String motDePasseTemporaire,
            @NotBlank @Size(min = 8, max = 100, message = "Le nouveau mot de passe doit contenir au moins 8 caractères")
            String nouveauMotDePasse) {
    }

    @Schema(description = "Jeton JWT (absent si le mot de passe temporaire doit d'abord être remplacé) et rôle, "
            + "utilisé par le Manager pour rediriger vers l'espace du rôle.")
    public record ConnexionReponse(String jeton, String identifiant, Role role, boolean doitChangerMotDePasse) {
    }

    public record PersonnelVue(Long id, String identifiant, String prenom, String nom, String telephone,
                               Role role, boolean actif, boolean doitChangerMotDePasse, long version, Instant creeLe) {

        static PersonnelVue de(Personnel p) {
            return new PersonnelVue(p.getId(), p.getIdentifiant(), p.getPrenom(), p.getNom(), p.getTelephone(),
                    p.getRole(), p.isActif(), p.isDoitChangerMotDePasse(), p.getVersion(), p.getCreeLe());
        }
    }

    public record PersonnelCreation(
            @NotBlank(message = "L'identifiant est obligatoire")
            @Pattern(regexp = "^[a-zA-Z0-9._-]{3,50}$", message = "Identifiant : 3 à 50 caractères (lettres, chiffres, . _ -)")
            String identifiant,
            @Size(max = 60) String prenom,
            @Size(max = 60) String nom,
            @Size(max = 20) String telephone,
            @NotNull(message = "Le rôle est obligatoire") Role role) {
    }

    public record PersonnelModification(
            @Size(max = 60) String prenom,
            @Size(max = 60) String nom,
            @Size(max = 20) String telephone,
            @NotNull(message = "Le rôle est obligatoire") Role role,
            @NotNull(message = "Le statut actif est obligatoire") Boolean actif) {
    }

    @Schema(description = "Compte cree (ou mot de passe reinitialise) : le mot de passe temporaire n'est affiché qu'une fois.")
    public record CompteAvecMotDePasseTemporaire(PersonnelVue personnel, String motDePasseTemporaire) {
    }
}
