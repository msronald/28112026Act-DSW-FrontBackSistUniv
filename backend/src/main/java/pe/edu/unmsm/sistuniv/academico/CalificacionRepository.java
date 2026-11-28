package pe.edu.unmsm.sistuniv.academico;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CalificacionRepository extends JpaRepository<Calificacion, Long> {

    List<Calificacion> findByMatriculaIdInOrderByRegistradaEnAsc(Collection<Long> matriculaIds);

    boolean existsByMatriculaIdAndEvaluacionIgnoreCase(Long matriculaId, String evaluacion);
}
