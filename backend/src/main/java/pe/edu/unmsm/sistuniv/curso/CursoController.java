package pe.edu.unmsm.sistuniv.curso;

import java.net.URI;
import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import pe.edu.unmsm.sistuniv.academico.dto.MatriculaRequest;
import pe.edu.unmsm.sistuniv.academico.dto.MatriculaResponse;
import pe.edu.unmsm.sistuniv.curso.dto.CursoRequest;
import pe.edu.unmsm.sistuniv.curso.dto.CursoResponse;

/** CRUD de cursos y gestión de matrículas. Solo ADMIN (ver SecurityConfig). */
@RestController
@RequestMapping("/api/cursos")
public class CursoController {

    private final CursoService service;

    public CursoController(CursoService service) {
        this.service = service;
    }

    @GetMapping
    public List<CursoResponse> listar() {
        return service.listar();
    }

    @GetMapping("/{id}")
    public CursoResponse obtener(@PathVariable Long id) {
        return service.obtener(id);
    }

    @PostMapping
    public ResponseEntity<CursoResponse> crear(@Valid @RequestBody CursoRequest req) {
        CursoResponse creado = service.crear(req);
        URI ubicacion = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(creado.id()).toUri();
        return ResponseEntity.created(ubicacion).body(creado);
    }

    @PutMapping("/{id}")
    public CursoResponse actualizar(@PathVariable Long id, @Valid @RequestBody CursoRequest req) {
        return service.actualizar(id, req);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        service.eliminar(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/matriculas")
    public List<MatriculaResponse> matriculas(@PathVariable Long id) {
        return service.listarMatriculas(id);
    }

    @PostMapping("/{id}/matriculas")
    public ResponseEntity<MatriculaResponse> matricular(@PathVariable Long id,
                                                        @Valid @RequestBody MatriculaRequest req) {
        MatriculaResponse m = service.matricular(id, req.estudianteId());
        URI ubicacion = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{mid}").buildAndExpand(m.id()).toUri();
        return ResponseEntity.created(ubicacion).body(m);
    }

    @DeleteMapping("/{id}/matriculas/{matriculaId}")
    public ResponseEntity<Void> retirar(@PathVariable Long id, @PathVariable Long matriculaId) {
        service.retirarMatricula(id, matriculaId);
        return ResponseEntity.noContent().build();
    }
}
