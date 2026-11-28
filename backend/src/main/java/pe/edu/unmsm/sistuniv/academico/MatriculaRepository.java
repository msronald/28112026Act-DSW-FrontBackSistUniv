package pe.edu.unmsm.sistuniv.academico;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MatriculaRepository extends JpaRepository<Matricula, Long> {

    @EntityGraph(attributePaths = "estudiante")
    List<Matricula> findByCursoIdOrderByEstudianteApellidosAsc(Long cursoId);

    @EntityGraph(attributePaths = {"curso", "curso.docente"})
    List<Matricula> findByEstudianteUsuarioUsernameOrderByCursoNombreAsc(String username);

    @EntityGraph(attributePaths = {"curso", "curso.docente", "curso.docente.usuario"})
    Optional<Matricula> findWithCursoById(Long id);

    boolean existsByEstudianteIdAndCursoId(Long estudianteId, Long cursoId);
}
