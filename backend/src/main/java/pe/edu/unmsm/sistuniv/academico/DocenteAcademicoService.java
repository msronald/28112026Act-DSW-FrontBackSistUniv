package pe.edu.unmsm.sistuniv.academico;

import java.util.List;
import java.util.Map;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import pe.edu.unmsm.sistuniv.academico.dto.AlumnoConNotasResponse;
import pe.edu.unmsm.sistuniv.academico.dto.CalificacionRequest;
import pe.edu.unmsm.sistuniv.academico.dto.CalificacionResponse;
import pe.edu.unmsm.sistuniv.common.error.ConflictoException;
import pe.edu.unmsm.sistuniv.common.error.RecursoNoEncontradoException;
import pe.edu.unmsm.sistuniv.curso.Curso;
import pe.edu.unmsm.sistuniv.curso.CursoRepository;
import pe.edu.unmsm.sistuniv.curso.dto.CursoResponse;
import pe.edu.unmsm.sistuniv.docente.Docente;
import pe.edu.unmsm.sistuniv.estudiante.Estudiante;

/**
 * Operaciones del rol DOCENTE. Además del rol, se verifica que el curso le pertenezca:
 * un docente no puede ver ni calificar alumnos de cursos de otro docente.
 */
@Service
@Transactional
public class DocenteAcademicoService {

    private final CursoRepository cursos;
    private final MatriculaRepository matriculas;
    private final CalificacionRepository calificaciones;

    public DocenteAcademicoService(CursoRepository cursos, MatriculaRepository matriculas,
                                   CalificacionRepository calificaciones) {
        this.cursos = cursos;
        this.matriculas = matriculas;
        this.calificaciones = calificaciones;
    }

    @Transactional(readOnly = true)
    public List<CursoResponse> misCursos(String username) {
        return cursos.findByDocenteUsuarioUsernameOrderByNombreAsc(username).stream()
                .map(CursoResponse::desde).toList();
    }

    @Transactional(readOnly = true)
    public List<AlumnoConNotasResponse> alumnos(String username, Long cursoId) {
        Curso curso = cursos.findById(cursoId)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe un curso con id " + cursoId));
        verificarQueEsSuCurso(curso, username);

        List<Matricula> lista = matriculas.findByCursoIdOrderByEstudianteApellidosAsc(cursoId);
        Map<Long, List<CalificacionResponse>> notas =
                NotasAgrupadas.de(calificaciones, lista.stream().map(Matricula::getId).toList());
        return lista.stream().map(m -> {
            Estudiante e = m.getEstudiante();
            return new AlumnoConNotasResponse(m.getId(), e.getId(),
                    e.getApellidos() + ", " + e.getNombres(), e.getEmail(),
                    notas.getOrDefault(m.getId(), List.of()));
        }).toList();
    }

    public CalificacionResponse registrar(String username, Long matriculaId, CalificacionRequest req) {
        Matricula matricula = matriculas.findWithCursoById(matriculaId)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe la matrícula " + matriculaId));
        verificarQueEsSuCurso(matricula.getCurso(), username);

        String evaluacion = req.evaluacion().trim();
        if (calificaciones.existsByMatriculaIdAndEvaluacionIgnoreCase(matriculaId, evaluacion)) {
            throw new ConflictoException("Ya se registró la nota de \"" + evaluacion + "\" para este alumno");
        }
        return CalificacionResponse.desde(
                calificaciones.save(new Calificacion(matricula, evaluacion, req.nota())));
    }

    private static void verificarQueEsSuCurso(Curso curso, String username) {
        Docente docente = curso.getDocente();
        boolean esSuyo = docente != null && docente.getUsuario() != null
                && docente.getUsuario().getUsername().equals(username);
        if (!esSuyo) {
            throw new AccessDeniedException("El curso no está asignado a este docente");
        }
    }
}
