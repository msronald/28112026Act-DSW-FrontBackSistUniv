package pe.edu.unmsm.sistuniv.docente;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface DocenteRepository extends JpaRepository<Docente, Long> {

    List<Docente> findAllByOrderByApellidosAscNombresAsc();

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    Optional<Docente> findByUsuarioUsername(String username);

    Optional<Docente> findByEmailIgnoreCase(String email);
}
