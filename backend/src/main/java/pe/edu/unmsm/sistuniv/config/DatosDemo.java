package pe.edu.unmsm.sistuniv.config;

import java.math.BigDecimal;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import pe.edu.unmsm.sistuniv.academico.Calificacion;
import pe.edu.unmsm.sistuniv.academico.CalificacionRepository;
import pe.edu.unmsm.sistuniv.academico.Matricula;
import pe.edu.unmsm.sistuniv.academico.MatriculaRepository;
import pe.edu.unmsm.sistuniv.curso.Curso;
import pe.edu.unmsm.sistuniv.curso.CursoRepository;
import pe.edu.unmsm.sistuniv.docente.Docente;
import pe.edu.unmsm.sistuniv.docente.DocenteRepository;
import pe.edu.unmsm.sistuniv.estudiante.Estudiante;
import pe.edu.unmsm.sistuniv.estudiante.EstudianteRepository;
import pe.edu.unmsm.sistuniv.seguridad.Rol;
import pe.edu.unmsm.sistuniv.seguridad.Usuario;
import pe.edu.unmsm.sistuniv.seguridad.UsuarioRepository;

/**
 * Carga usuarios y datos de demostración al iniciar, solo en el perfil "dev"
 * y solo si todavía no hay usuarios. La contraseña se toma de APP_SEED_PASSWORD.
 */
@Component
@Profile("dev")
public class DatosDemo implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DatosDemo.class);

    private final UsuarioRepository usuarios;
    private final EstudianteRepository estudiantes;
    private final DocenteRepository docentes;
    private final CursoRepository cursos;
    private final MatriculaRepository matriculas;
    private final CalificacionRepository calificaciones;
    private final PasswordEncoder encoder;
    private final String password;

    public DatosDemo(UsuarioRepository usuarios, EstudianteRepository estudiantes, DocenteRepository docentes,
                     CursoRepository cursos, MatriculaRepository matriculas,
                     CalificacionRepository calificaciones, PasswordEncoder encoder,
                     @Value("${app.seed.password}") String password) {
        this.usuarios = usuarios;
        this.estudiantes = estudiantes;
        this.docentes = docentes;
        this.cursos = cursos;
        this.matriculas = matriculas;
        this.calificaciones = calificaciones;
        this.encoder = encoder;
        this.password = password;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (usuarios.count() > 0) {
            return;
        }
        cuenta("admin", Rol.ADMIN);

        Docente ramirez = docente("Carlos", "Ramírez Soto", "cramirez@unmsm.edu.pe", "docente1");
        Docente salazar = docente("Lucía", "Salazar Vega", "lsalazar@unmsm.edu.pe", "docente2");

        Estudiante ana = estudiante("Ana", "Torres Quispe", "ana.torres@unmsm.edu.pe", "estudiante1");
        Estudiante luis = estudiante("Luis", "Mendoza Rojas", "luis.mendoza@unmsm.edu.pe", "estudiante2");
        Estudiante rosa = estudiante("Rosa", "Huamán Flores", "rosa.huaman@unmsm.edu.pe", null);

        Curso web = cursos.save(new Curso("Desarrollo de Sistemas Web", ramirez));
        Curso bd = cursos.save(new Curso("Base de Datos II", salazar));
        Curso req = cursos.save(new Curso("Ingeniería de Requisitos", ramirez));

        Matricula anaWeb = matriculas.save(new Matricula(ana, web));
        matriculas.save(new Matricula(ana, bd));
        Matricula luisWeb = matriculas.save(new Matricula(luis, web));
        matriculas.save(new Matricula(luis, req));
        matriculas.save(new Matricula(rosa, bd));

        calificaciones.save(new Calificacion(anaWeb, "Examen parcial", new BigDecimal("16.50")));
        calificaciones.save(new Calificacion(luisWeb, "Examen parcial", new BigDecimal("13.00")));

        log.info("Datos de demostración creados: admin, docente1, docente2, estudiante1, estudiante2");
    }

    private Usuario cuenta(String username, Rol rol) {
        return usuarios.save(new Usuario(username, encoder.encode(password), rol));
    }

    private Docente docente(String nombres, String apellidos, String email, String username) {
        Docente d = docentes.findByEmailIgnoreCase(email).orElseGet(() -> new Docente(nombres, apellidos, email));
        d.setUsuario(cuenta(username, Rol.DOCENTE));
        return docentes.save(d);
    }

    private Estudiante estudiante(String nombres, String apellidos, String email, String username) {
        Estudiante e = estudiantes.findByEmailIgnoreCase(email)
                .orElseGet(() -> new Estudiante(nombres, apellidos, email));
        if (username != null) {
            e.setUsuario(cuenta(username, Rol.ESTUDIANTE));
        }
        return estudiantes.save(e);
    }
}
