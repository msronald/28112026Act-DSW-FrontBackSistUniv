package pe.edu.unmsm.sistuniv.curso.dto;

import pe.edu.unmsm.sistuniv.curso.Curso;
import pe.edu.unmsm.sistuniv.docente.Docente;

public record CursoResponse(Long id, String nombre, Long docenteId, String docente) {

    public static CursoResponse desde(Curso c) {
        Docente d = c.getDocente();
        return new CursoResponse(c.getId(), c.getNombre(),
                d == null ? null : d.getId(),
                d == null ? null : d.getNombres() + " " + d.getApellidos());
    }
}
