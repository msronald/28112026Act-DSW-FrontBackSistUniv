package pe.edu.unmsm.sistuniv.academico.dto;

import jakarta.validation.constraints.NotNull;

public record MatriculaRequest(@NotNull(message = "Debe indicar el estudiante") Long estudianteId) {
}
