package pe.edu.unmsm.sistuniv.academico.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import pe.edu.unmsm.sistuniv.academico.Calificacion;

public record CalificacionResponse(Long id, Long matriculaId, String evaluacion, BigDecimal nota,
                                   LocalDateTime registradaEn) {

    public static CalificacionResponse desde(Calificacion c) {
        return new CalificacionResponse(c.getId(), c.getMatricula().getId(), c.getEvaluacion(),
                c.getNota(), c.getRegistradaEn());
    }
}
