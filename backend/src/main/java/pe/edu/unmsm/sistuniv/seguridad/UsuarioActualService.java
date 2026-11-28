package pe.edu.unmsm.sistuniv.seguridad;

import org.springframework.security.authentication.InsufficientAuthenticationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import pe.edu.unmsm.sistuniv.docente.DocenteRepository;
import pe.edu.unmsm.sistuniv.estudiante.EstudianteRepository;
import pe.edu.unmsm.sistuniv.seguridad.dto.UsuarioActual;

@Service
@Transactional(readOnly = true)
public class UsuarioActualService {

    private final UsuarioRepository usuarios;
    private final EstudianteRepository estudiantes;
    private final DocenteRepository docentes;

    public UsuarioActualService(UsuarioRepository usuarios, EstudianteRepository estudiantes,
                                DocenteRepository docentes) {
        this.usuarios = usuarios;
        this.estudiantes = estudiantes;
        this.docentes = docentes;
    }

    public UsuarioActual de(String username) {
        Usuario u = usuarios.findByUsername(username)
                .orElseThrow(() -> new InsufficientAuthenticationException("La cuenta ya no existe"));
        String nombre = switch (u.getRol()) {
            case ADMIN -> "Administrador";
            case DOCENTE -> docentes.findByUsuarioUsername(username)
                    .map(d -> d.getNombres() + " " + d.getApellidos()).orElse(username);
            case ESTUDIANTE -> estudiantes.findByUsuarioUsername(username)
                    .map(e -> e.getNombres() + " " + e.getApellidos()).orElse(username);
        };
        return new UsuarioActual(u.getId(), u.getUsername(), u.getRol(), nombre);
    }
}
