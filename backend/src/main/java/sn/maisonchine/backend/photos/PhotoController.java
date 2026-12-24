package sn.maisonchine.backend.photos;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Arrays;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import sn.maisonchine.backend.commun.RequeteInvalideException;
import sn.maisonchine.backend.commun.RessourceIntrouvableException;

/**
 * Photos produits deposees par la Gerante, stockees sur disque (volume Docker).
 * Le format est verifie sur le contenu reel du fichier (signature), pas sur
 * son nom ni son type declare ; le nom stocke est aleatoire.
 */
@RestController
@RequestMapping("/photos")
@Tag(name = "Photos")
public class PhotoController {

    private static final long TAILLE_MAX = 2L * 1024 * 1024;
    private static final Pattern NOM_VALIDE = Pattern.compile("^[0-9a-f-]{36}\\.(jpg|png|webp)$");

    /** Nom de fichier accepte : UUID + extension (jamais de chemin). */
    static boolean nomValide(String nom) {
        return NOM_VALIDE.matcher(nom).matches();
    }

    private final Path dossier;

    public PhotoController(@Value("${app.photos.dossier}") String dossier) throws IOException {
        this.dossier = Path.of(dossier).toAbsolutePath().normalize();
        Files.createDirectories(this.dossier);
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('GERANT')")
    @Operation(summary = "Déposer une photo (JPEG, PNG ou WebP, 2 Mo max) ; renvoie l'URL à mettre dans photoUrl")
    public Map<String, String> deposer(@RequestParam("fichier") MultipartFile fichier) throws IOException {
        if (fichier.isEmpty() || fichier.getSize() > TAILLE_MAX) {
            throw new RequeteInvalideException("PHOTO_INVALIDE", "Photo vide ou trop volumineuse (2 Mo maximum).", "fichier");
        }
        byte[] entete;
        try (InputStream in = fichier.getInputStream()) {
            entete = in.readNBytes(12);
        }
        String extension = extension(entete);
        if (extension == null) {
            throw new RequeteInvalideException("PHOTO_INVALIDE", "Format non pris en charge : JPEG, PNG ou WebP uniquement.", "fichier");
        }
        String nom = UUID.randomUUID() + "." + extension;
        fichier.transferTo(dossier.resolve(nom));
        return Map.of("url", "/api/v1/photos/" + nom);
    }

    @GetMapping("/{nom}")
    public ResponseEntity<Resource> lire(@PathVariable String nom) {
        if (!NOM_VALIDE.matcher(nom).matches() || !Files.isRegularFile(dossier.resolve(nom))) {
            throw new RessourceIntrouvableException("Photo introuvable");
        }
        MediaType type = switch (nom.substring(nom.lastIndexOf('.') + 1)) {
            case "png" -> MediaType.IMAGE_PNG;
            case "webp" -> MediaType.parseMediaType("image/webp");
            default -> MediaType.IMAGE_JPEG;
        };
        return ResponseEntity.ok().contentType(type)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic().immutable())
                .header("X-Content-Type-Options", "nosniff")
                .body(new FileSystemResource(dossier.resolve(nom)));
    }

    static String extension(byte[] e) {
        if (e.length >= 3 && (e[0] & 0xFF) == 0xFF && (e[1] & 0xFF) == 0xD8 && (e[2] & 0xFF) == 0xFF) {
            return "jpg";
        }
        if (e.length >= 8 && Arrays.equals(Arrays.copyOf(e, 8),
                new byte[] {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A})) {
            return "png";
        }
        if (e.length >= 12 && e[0] == 'R' && e[1] == 'I' && e[2] == 'F' && e[3] == 'F'
                && e[8] == 'W' && e[9] == 'E' && e[10] == 'B' && e[11] == 'P') {
            return "webp";
        }
        return null;
    }
}
