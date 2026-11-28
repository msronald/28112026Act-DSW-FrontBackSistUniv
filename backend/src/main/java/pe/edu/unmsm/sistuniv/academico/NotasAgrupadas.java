package pe.edu.unmsm.sistuniv.academico;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import pe.edu.unmsm.sistuniv.academico.dto.CalificacionResponse;

/** Carga en una sola consulta las notas de varias matrículas y las agrupa por matrícula. */
final class NotasAgrupadas {

    private NotasAgrupadas() {
    }

    static Map<Long, List<CalificacionResponse>> de(CalificacionRepository repo, Collection<Long> matriculaIds) {
        if (matriculaIds.isEmpty()) {
            return Map.of();
        }
        return repo.findByMatriculaIdInOrderByRegistradaEnAsc(matriculaIds).stream()
                .map(CalificacionResponse::desde)
                .collect(Collectors.groupingBy(CalificacionResponse::matriculaId));
    }
}
