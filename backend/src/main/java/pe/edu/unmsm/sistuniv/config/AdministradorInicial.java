package pe.edu.unmsm.sistuniv.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import pe.edu.unmsm.sistuniv.seguridad.Rol;
import pe.edu.unmsm.sistuniv.seguridad.Usuario;
import pe.edu.unmsm.sistuniv.seguridad.UsuarioRepository;

/**
 * En producción no se cargan datos de demostración. Si la base no tiene usuarios y se
 * definió APP_ADMIN_PASSWORD, se crea el primer administrador con esa contraseña.
 */
@Component
@Profile("prod")
public class AdministradorInicial implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdministradorInicial.class);

    private final UsuarioRepository usuarios;
    private final PasswordEncoder encoder;
    private final String username;
    private final String password;

    public AdministradorInicial(UsuarioRepository usuarios, PasswordEncoder encoder,
                                @Value("${APP_ADMIN_USERNAME:admin}") String username,
                                @Value("${APP_ADMIN_PASSWORD:}") String password) {
        this.usuarios = usuarios;
        this.encoder = encoder;
        this.username = username;
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (usuarios.count() > 0) {
            return;
        }
        if (!StringUtils.hasText(password)) {
            log.warn("No hay usuarios y APP_ADMIN_PASSWORD no está definida: no se creó el administrador");
            return;
        }
        usuarios.save(new Usuario(username, encoder.encode(password), Rol.ADMIN));
        log.info("Administrador inicial '{}' creado", username);
    }
}
