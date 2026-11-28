package pe.edu.unmsm.sistuniv.academico.dto;

import java.util.List;

/** Vista del docente: un alumno matriculado en su curso con sus notas. */
public record AlumnoConNotasResponse(Long matriculaId, Long estudianteId, String estudiante, String email,
                                     List<CalificacionResponse> calificaciones) {
}
