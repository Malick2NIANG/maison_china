package sn.maisonchine.backend.photos;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.Test;

class PhotoControllerTest {

    @Test
    void reconnaitLeFormatAuContenu() {
        assertEquals("jpg", PhotoController.extension(new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0x00}));
        assertEquals("png", PhotoController.extension(new byte[] {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A}));
        assertEquals("webp", PhotoController.extension("RIFF0000WEBP".getBytes(StandardCharsets.US_ASCII)));
    }

    @Test
    void refuseUnFauxFichierImage() {
        assertNull(PhotoController.extension("<svg onload=alert(1)>".getBytes(StandardCharsets.US_ASCII)));
    }
}
