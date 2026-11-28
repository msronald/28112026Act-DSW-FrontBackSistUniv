package pe.edu.unmsm.sistuniv.curso;

import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CursoRepository extends JpaRepository<Curso, Long> {

    @EntityGraph(attributePaths = "docente")
    List<Curso> findAllByOrderByNombreAsc();

    @EntityGraph(attributePaths = "docente")
    List<Curso> findByDocenteUsuarioUsernameOrderByNombreAsc(String username);

    boolean existsByNombreIgnoreCase(String nombre);

    boolean existsByNombreIgnoreCaseAndIdNot(String nombre, Long id);
}
