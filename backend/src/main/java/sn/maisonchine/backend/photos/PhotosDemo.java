package sn.maisonchine.backend.photos;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Component;

/**
 * Profil dev : copie les photos du catalogue de lancement (db/demo/photos) dans
 * le dossier des photos, pour que les photo_url du script R__demo_catalogue.sql
 * soient servies par GET /api/v1/photos/{nom}. Ne remplace jamais un fichier
 * existant.
 */
@Component
@Profile("dev")
public class PhotosDemo implements ApplicationRunner {

    private static final Logger LOG = LoggerFactory.getLogger(PhotosDemo.class);

    private final Path dossier;

    public PhotosDemo(@Value("${app.photos.dossier}") String dossier) {
        this.dossier = Path.of(dossier).toAbsolutePath().normalize();
    }

    @Override
    public void run(ApplicationArguments args) throws IOException {
        Files.createDirectories(dossier);
        int copiees = 0;
        for (Resource r : new PathMatchingResourcePatternResolver().getResources("classpath:db/demo/photos/*.jpg")) {
            String nom = r.getFilename();
            if (nom == null || !PhotoController.nomValide(nom)) {
                continue;
            }
            Path cible = dossier.resolve(nom);
            if (Files.exists(cible)) {
                continue;
            }
            try (InputStream in = r.getInputStream()) {
                Files.copy(in, cible);
                copiees++;
            }
        }
        if (copiees > 0) {
            LOG.info("Catalogue de demonstration : {} photo(s) copiee(s) dans {}", copiees, dossier);
        }
    }
}
