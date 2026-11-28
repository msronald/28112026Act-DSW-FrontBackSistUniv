package pe.edu.unmsm.sistuniv.curso.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** docenteId es opcional: un curso puede crearse sin docente asignado. */
public record CursoRequest(
        @NotBlank(message = "El nombre del curso es obligatorio")
        @Size(max = 120, message = "El nombre admite como máximo 120 caracteres")
        String nombre,
        Long docenteId) {
}
