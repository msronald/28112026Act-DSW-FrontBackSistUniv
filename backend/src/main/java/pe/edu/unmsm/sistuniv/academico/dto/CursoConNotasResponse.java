package pe.edu.unmsm.sistuniv.academico.dto;

import java.util.List;

/** Vista del estudiante: un curso en el que está matriculado con sus notas. */
public record CursoConNotasResponse(Long cursoId, String curso, String docente,
                                    List<CalificacionResponse> calificaciones) {
}
