package pe.edu.unmsm.sistuniv.academico.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CalificacionRequest(
        @NotBlank(message = "Indique la evaluación (por ejemplo, Examen parcial)")
        @Size(max = 50, message = "La evaluación admite como máximo 50 caracteres")
        String evaluacion,

        @NotNull(message = "La nota es obligatoria")
        @DecimalMin(value = "0", message = "La nota mínima es 0")
        @DecimalMax(value = "20", message = "La nota máxima es 20")
        @Digits(integer = 2, fraction = 2, message = "La nota admite hasta 2 decimales")
        BigDecimal nota) {
}
