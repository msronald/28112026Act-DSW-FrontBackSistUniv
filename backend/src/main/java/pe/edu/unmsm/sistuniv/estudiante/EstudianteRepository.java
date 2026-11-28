package pe.edu.unmsm.sistuniv.estudiante;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface EstudianteRepository extends JpaRepository<Estudiante, Long> {

    List<Estudiante> findAllByOrderByApellidosAscNombresAsc();

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    Optional<Estudiante> findByUsuarioUsername(String username);

    Optional<Estudiante> findByEmailIgnoreCase(String email);
}
