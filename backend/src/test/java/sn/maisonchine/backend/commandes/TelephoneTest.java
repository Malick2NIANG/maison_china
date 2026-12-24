package sn.maisonchine.backend.commandes;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Optional;

import org.junit.jupiter.api.Test;

class TelephoneTest {

    @Test
    void normaliseLesFormatsCourants() {
        assertEquals(Optional.of("+221771234567"), Telephone.normaliser("77 123 45 67"));
        assertEquals(Optional.of("+221771234567"), Telephone.normaliser("+221 77 123 45 67"));
        assertEquals(Optional.of("+221781234567"), Telephone.normaliser("00221781234567"));
        assertEquals(Optional.of("+221338201234"), Telephone.normaliser("33-820-12-34"));
    }

    @Test
    void refuseLesNumerosInvalides() {
        assertTrue(Telephone.normaliser("12345").isEmpty());
        assertTrue(Telephone.normaliser("791234567").isEmpty());
        assertTrue(Telephone.normaliser("+33612345678").isEmpty());
        assertTrue(Telephone.normaliser(null).isEmpty());
    }
}
