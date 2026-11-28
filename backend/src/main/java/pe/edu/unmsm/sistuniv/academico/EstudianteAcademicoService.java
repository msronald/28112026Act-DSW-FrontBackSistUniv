package pe.edu.unmsm.sistuniv.academico;

import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import pe.edu.unmsm.sistuniv.academico.dto.CalificacionResponse;
import pe.edu.unmsm.sistuniv.academico.dto.CursoConNotasResponse;
import pe.edu.unmsm.sistuniv.docente.Docente;

/**
 * Operaciones del rol ESTUDIANTE. Las consultas se filtran por el usuario autenticado,
 * así que un estudiante nunca recibe datos de otro (no se reciben ids en la URL).
 */
@Service
@Transactional(readOnly = true)
public class EstudianteAcademicoService {

    private final MatriculaRepository matriculas;
    private final CalificacionRepository calificaciones;

    public EstudianteAcademicoService(MatriculaRepository matriculas, CalificacionRepository calificaciones) {
        this.matriculas = matriculas;
        this.calificaciones = calificaciones;
    }

    public List<CursoConNotasResponse> misCursos(String username) {
        List<Matricula> lista = matriculas.findByEstudianteUsuarioUsernameOrderByCursoNombreAsc(username);
        Map<Long, List<CalificacionResponse>> notas =
                NotasAgrupadas.de(calificaciones, lista.stream().map(Matricula::getId).toList());
        return lista.stream().map(m -> {
            Docente d = m.getCurso().getDocente();
            return new CursoConNotasResponse(m.getCurso().getId(), m.getCurso().getNombre(),
                    d == null ? null : d.getNombres() + " " + d.getApellidos(),
                    notas.getOrDefault(m.getId(), List.of()));
        }).toList();
    }
}
