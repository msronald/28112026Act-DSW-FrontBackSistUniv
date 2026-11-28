package pe.edu.unmsm.sistuniv.docente;

import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import pe.edu.unmsm.sistuniv.common.error.ConflictoException;
import pe.edu.unmsm.sistuniv.common.error.RecursoNoEncontradoException;
import pe.edu.unmsm.sistuniv.docente.dto.DocenteRequest;
import pe.edu.unmsm.sistuniv.docente.dto.DocenteResponse;
import pe.edu.unmsm.sistuniv.seguridad.Usuario;
import pe.edu.unmsm.sistuniv.seguridad.UsuarioRepository;

/** Reglas de negocio de docentes. */
@Service
@Transactional
public class DocenteService {

    private final DocenteRepository repository;
    private final UsuarioRepository usuarioRepository;

    public DocenteService(DocenteRepository repository, UsuarioRepository usuarioRepository) {
        this.repository = repository;
        this.usuarioRepository = usuarioRepository;
    }

    @Transactional(readOnly = true)
    public List<DocenteResponse> listar() {
        return repository.findAllByOrderByApellidosAscNombresAsc().stream()
                .map(DocenteResponse::desde)
                .toList();
    }

    @Transactional(readOnly = true)
    public DocenteResponse obtener(Long id) {
        return DocenteResponse.desde(buscar(id));
    }

    public DocenteResponse crear(DocenteRequest req) {
        String email = normalizarEmail(req.email());
        if (repository.existsByEmailIgnoreCase(email)) {
            throw new ConflictoException("Ya existe un docente con el email " + email);
        }
        Docente nuevo = new Docente(req.nombres().trim(), req.apellidos().trim(), email);
        return DocenteResponse.desde(repository.save(nuevo));
    }

    public DocenteResponse actualizar(Long id, DocenteRequest req) {
        Docente docente = buscar(id);
        String email = normalizarEmail(req.email());
        if (repository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw new ConflictoException("Ya existe otro docente con el email " + email);
        }
        docente.setNombres(req.nombres().trim());
        docente.setApellidos(req.apellidos().trim());
        docente.setEmail(email);
        return DocenteResponse.desde(repository.save(docente));
    }

    /**
     * Elimina al docente. Sus cursos quedan sin docente asignado (ON DELETE SET NULL);
     * si tenía cuenta de usuario, también se elimina para que no pueda volver a ingresar.
     */
    public void eliminar(Long id) {
        Docente docente = buscar(id);
        Usuario cuenta = docente.getUsuario();
        repository.delete(docente);
        if (cuenta != null) {
            repository.flush();
            usuarioRepository.delete(cuenta);
        }
    }

    Docente buscar(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No existe un docente con id " + id));
    }

    private static String normalizarEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
