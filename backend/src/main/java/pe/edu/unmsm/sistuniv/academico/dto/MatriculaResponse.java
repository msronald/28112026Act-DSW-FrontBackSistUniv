package pe.edu.unmsm.sistuniv.academico.dto;

import pe.edu.unmsm.sistuniv.academico.Matricula;
import pe.edu.unmsm.sistuniv.estudiante.Estudiante;

public record MatriculaResponse(Long id, Long estudianteId, String estudiante, String email) {

    public static MatriculaResponse desde(Matricula m) {
        Estudiante e = m.getEstudiante();
        return new MatriculaResponse(m.getId(), e.getId(),
                e.getApellidos() + ", " + e.getNombres(), e.getEmail());
    }
}
