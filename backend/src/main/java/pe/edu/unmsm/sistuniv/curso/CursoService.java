package pe.edu.unmsm.sistuniv.curso;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import pe.edu.unmsm.sistuniv.academico.Matricula;
import pe.edu.unmsm.sistuniv.academico.MatriculaRepository;
import pe.edu.unmsm.sistuniv.academico.dto.MatriculaResponse;
import pe.edu.unmsm.sistuniv.common.error.ConflictoException;
import pe.edu.unmsm.sistuniv.common.error.RecursoNoEncontradoException;
import pe.edu.unmsm.sistuniv.curso.dto.CursoRequest;
import pe.edu.unmsm.sistuniv.curso.dto.CursoResponse;
import pe.edu.unmsm.sistuniv.docente.Docente;
import pe.edu.unmsm.sistuniv.docente.DocenteRepository;
import pe.edu.unmsm.sistuniv.estudiante.Estudiante;
import pe.edu.unmsm.sistuniv.estudiante.EstudianteRepository;

/** Gestión de cursos y matrículas (rol administrador). */
@Service
@Transactional
public class CursoService {

    private final CursoRepository cursos;
    private final DocenteRepository docentes;
    private final EstudianteRepository estudiantes;
    private final MatriculaRepository matriculas;

    public CursoService(CursoRepository cursos, DocenteRepository docentes,
                        EstudianteRepository estudiantes, MatriculaRepository matriculas) {
        this.cursos = cursos;
        this.docentes = docentes;
        this.estudiantes = estudiantes;
        this.matriculas = matriculas;
    }

    @Transactional(readOnly = true)
    public List<CursoResponse> listar() {
        return cursos.findAllByOrderByNombreAsc().stream().map(CursoResponse::desde).toList();
    }

    @Transactional(readOnly = true)
    public CursoResponse obtener(Long id) {
        return CursoResponse.desde(buscar(id));
    }

    public CursoResponse crear(CursoRequest req) {
        String nombre = req.nombre().trim();
        if (cursos.existsByNombreIgnoreCase(nombre)) {
            throw new ConflictoException("Ya existe un curso llamado " + nombre);
        }
        return CursoResponse.desde(cursos.save(new Curso(nombre, docente(req.docenteId()))));
    }

    public CursoResponse actualizar(Long id, CursoRequest req) {
        Curso curso = buscar(id);
        String nombre = req.nombre().trim();
        if (cursos.existsByNombreIgnoreCaseAndIdNot(nombre, id)) {
            throw new ConflictoException("Ya existe otro curso llamado " + nombre);
        }
        curso.setNombre(nombre);
        curso.setDocente(docente(req.docenteId()));
        return CursoResponse.desde(cursos.save(curso));
    }

    /** Las matrículas y calificaciones del curso se eliminan en cascada en PostgreSQL. */
    public void eliminar(Long id) {
        cursos.delete(buscar(id));
    }

    @Transactional(readOnly = true)
    public List<MatriculaResponse> listarMatriculas(Long cursoId) {
        buscar(cursoId);
        return matriculas.findByCursoIdOrderByEstudianteApellidosAsc(cursoId).stream()
                .map(MatriculaResponse::desde).toList();
    }

    public MatriculaResponse matricular(Long cursoId, Long estudianteId) {
        Curso curso = buscar(cursoId);
        Estudiante estudiante = estudiantes.findById(estudianteId)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No existe un estudiante con id " + estudianteId));
        if (matriculas.existsByEstudianteIdAndCursoId(estudianteId, cursoId)) {
            throw new ConflictoException("El estudiante ya está matriculado en " + curso.getNombre());
        }
        return MatriculaResponse.desde(matriculas.save(new Matricula(estudiante, curso)));
    }

    public void retirarMatricula(Long cursoId, Long matriculaId) {
        Matricula m = matriculas.findById(matriculaId)
                .filter(x -> x.getCurso().getId().equals(cursoId))
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No existe la matrícula " + matriculaId + " en el curso " + cursoId));
        matriculas.delete(m);
    }

    private Curso buscar(Long id) {
        return cursos.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe un curso con id " + id));
    }

    private Docente docente(Long docenteId) {
        if (docenteId == null) {
            return null;
        }
        return docentes.findById(docenteId)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe un docente con id " + docenteId));
    }
}
