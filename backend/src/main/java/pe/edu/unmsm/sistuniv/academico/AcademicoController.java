package pe.edu.unmsm.sistuniv.academico;

import java.security.Principal;
import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import pe.edu.unmsm.sistuniv.academico.dto.AlumnoConNotasResponse;
import pe.edu.unmsm.sistuniv.academico.dto.CalificacionRequest;
import pe.edu.unmsm.sistuniv.academico.dto.CalificacionResponse;
import pe.edu.unmsm.sistuniv.academico.dto.CursoConNotasResponse;
import pe.edu.unmsm.sistuniv.curso.dto.CursoResponse;

/**
 * Endpoints de docentes (/api/docente/**) y estudiantes (/api/estudiante/**).
 * El rol se exige en SecurityConfig; el usuario se toma de la sesión, nunca del cliente.
 */
@RestController
public class AcademicoController {

    private final DocenteAcademicoService docente;
    private final EstudianteAcademicoService estudiante;

    public AcademicoController(DocenteAcademicoService docente, EstudianteAcademicoService estudiante) {
        this.docente = docente;
        this.estudiante = estudiante;
    }

    @GetMapping("/api/docente/cursos")
    public List<CursoResponse> cursosDelDocente(Principal usuario) {
        return docente.misCursos(usuario.getName());
    }

    @GetMapping("/api/docente/cursos/{cursoId}/alumnos")
    public List<AlumnoConNotasResponse> alumnos(Principal usuario, @PathVariable Long cursoId) {
        return docente.alumnos(usuario.getName(), cursoId);
    }

    @PostMapping("/api/docente/matriculas/{matriculaId}/calificaciones")
    @ResponseStatus(HttpStatus.CREATED)
    public CalificacionResponse registrarCalificacion(Principal usuario, @PathVariable Long matriculaId,
                                                      @Valid @RequestBody CalificacionRequest req) {
        return docente.registrar(usuario.getName(), matriculaId, req);
    }

    @GetMapping("/api/estudiante/cursos")
    public List<CursoConNotasResponse> cursosDelEstudiante(Principal usuario) {
        return estudiante.misCursos(usuario.getName());
    }
}
