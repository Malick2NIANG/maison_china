package sn.maisonchine.backend.commun;

import java.util.List;
import java.util.function.Function;

import io.swagger.v3.oas.annotations.media.Schema;

/** Page de resultats (listes potentiellement longues : produits, commandes). */
@Schema(description = "Page de resultats")
public record Page<T>(List<T> contenu, int page, int taille, long totalElements, int totalPages) {

    public static <E, T> Page<T> de(org.springframework.data.domain.Page<E> source, Function<E, T> conversion) {
        return new Page<>(source.getContent().stream().map(conversion).toList(),
                source.getNumber(), source.getSize(), source.getTotalElements(), source.getTotalPages());
    }
}
