package pe.edu.unmsm.sistuniv.estudiante;

import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import pe.edu.unmsm.sistuniv.common.error.ConflictoException;
import pe.edu.unmsm.sistuniv.common.error.RecursoNoEncontradoException;
import pe.edu.unmsm.sistuniv.estudiante.dto.EstudianteRequest;
import pe.edu.unmsm.sistuniv.estudiante.dto.EstudianteResponse;

/** Reglas de negocio de estudiantes. */
@Service
@Transactional
public class EstudianteService {

    private final EstudianteRepository repository;

    public EstudianteService(EstudianteRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<EstudianteResponse> listar() {
        return repository.findAllByOrderByApellidosAscNombresAsc().stream()
                .map(EstudianteResponse::desde)
                .toList();
    }

    @Transactional(readOnly = true)
    public EstudianteResponse obtener(Long id) {
        return EstudianteResponse.desde(buscar(id));
    }

    public EstudianteResponse crear(EstudianteRequest req) {
        String email = normalizarEmail(req.email());
        if (repository.existsByEmailIgnoreCase(email)) {
            throw new ConflictoException("Ya existe un estudiante con el email " + email);
        }
        Estudiante nuevo = new Estudiante(req.nombres().trim(), req.apellidos().trim(), email);
        return EstudianteResponse.desde(repository.save(nuevo));
    }

    public EstudianteResponse actualizar(Long id, EstudianteRequest req) {
        Estudiante estudiante = buscar(id);
        String email = normalizarEmail(req.email());
        if (repository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw new ConflictoException("Ya existe otro estudiante con el email " + email);
        }
        estudiante.setNombres(req.nombres().trim());
        estudiante.setApellidos(req.apellidos().trim());
        estudiante.setEmail(email);
        return EstudianteResponse.desde(repository.save(estudiante));
    }

    public void eliminar(Long id) {
        repository.delete(buscar(id));
    }

    Estudiante buscar(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No existe un estudiante con id " + id));
    }

    private static String normalizarEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
