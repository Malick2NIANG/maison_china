package sn.maisonchine.backend.photos;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class PhotosDemoTest {

    @Test
    void copieLesPhotosDuCatalogueSansEcraserLesExistantes(@TempDir Path dossier) throws Exception {
        String existante = "7d8033f4-843b-435d-9971-590c514d12fc.jpg";
        Files.writeString(dossier.resolve(existante), "deja la");

        new PhotosDemo(dossier.toString()).run(null);

        List<Path> fichiers;
        try (var flux = Files.list(dossier)) {
            fichiers = flux.toList();
        }
        assertEquals(16, fichiers.size(), "les 16 photos du catalogue de lancement (une par categorie)");
        assertTrue(fichiers.stream().allMatch(f -> PhotoController.nomValide(f.getFileName().toString())));
        assertEquals("deja la", Files.readString(dossier.resolve(existante)), "fichier existant conserve");
    }
}
