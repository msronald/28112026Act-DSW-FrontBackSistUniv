package pe.edu.unmsm.sistuniv.seguridad;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.Duration;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.web.ServerProperties;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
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

/**
 * Pruebas de autenticación, sesión y autorización por rol y por propiedad del recurso.
 * Usan la cadena de filtros real de Spring Security y PostgreSQL.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class SeguridadTest {

    private static final String CLAVE = "Clave-de-prueba-1";

    @Autowired MockMvc mvc;
    @Autowired PasswordEncoder encoder;
    @Autowired UsuarioRepository usuarios;
    @Autowired DocenteRepository docentes;
    @Autowired EstudianteRepository estudiantes;
    @Autowired CursoRepository cursos;
    @Autowired MatriculaRepository matriculas;
    @Autowired CalificacionRepository calificaciones;
    @Autowired ServerProperties serverProperties;

    Curso cursoDoc1;
    Curso cursoDoc2;
    Matricula matriculaEst1;
    Matricula matriculaEst2;

    @BeforeEach
    void datos() {
        cuenta("t_admin", Rol.ADMIN);
        Docente d1 = new Docente("Carlos", "Ramírez", "t_doc1@unmsm.edu.pe");
        d1.setUsuario(cuenta("t_doc1", Rol.DOCENTE));
        Docente d2 = new Docente("Lucía", "Salazar", "t_doc2@unmsm.edu.pe");
        d2.setUsuario(cuenta("t_doc2", Rol.DOCENTE));
        docentes.save(d1);
        docentes.save(d2);

        Estudiante e1 = new Estudiante("Ana", "Torres", "t_est1@unmsm.edu.pe");
        e1.setUsuario(cuenta("t_est1", Rol.ESTUDIANTE));
        Estudiante e2 = new Estudiante("Luis", "Mendoza", "t_est2@unmsm.edu.pe");
        e2.setUsuario(cuenta("t_est2", Rol.ESTUDIANTE));
        estudiantes.save(e1);
        estudiantes.save(e2);

        cursoDoc1 = cursos.save(new Curso("T Curso del docente 1", d1));
        cursoDoc2 = cursos.save(new Curso("T Curso del docente 2", d2));
        matriculaEst1 = matriculas.save(new Matricula(e1, cursoDoc1));
        matriculaEst2 = matriculas.save(new Matricula(e2, cursoDoc2));
        calificaciones.save(new Calificacion(matriculaEst2, "Parcial", new BigDecimal("15.00")));
    }

    private Usuario cuenta(String username, Rol rol) {
        return usuarios.save(new Usuario(username, encoder.encode(CLAVE), rol));
    }

    private MockHttpSession login(String username) throws Exception {
        return (MockHttpSession) mvc.perform(post("/api/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + CLAVE + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getRequest().getSession(false);
    }

    // ---------- Autenticación y sesión ----------

    @Test
    void loginValidoCreaSesionYMeDevuelveElUsuario() throws Exception {
        MockHttpSession sesion = login("t_doc1");

        assertThat(sesion.getAttribute("SPRING_SECURITY_CONTEXT")).isNotNull();
        mvc.perform(get("/api/auth/me").session(sesion))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("t_doc1"))
                .andExpect(jsonPath("$.rol").value("DOCENTE"))
                .andExpect(jsonPath("$.nombre").value("Carlos Ramírez"));
    }

    @Test
    void loginConContrasenaIncorrectaDevuelve401() throws Exception {
        mvc.perform(post("/api/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"t_admin\",\"password\":\"incorrecta\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Usuario o contraseña incorrectos."));
    }

    @Test
    void loginConUsuarioInexistenteDevuelveElMismo401() throws Exception {
        mvc.perform(post("/api/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"no_existe\",\"password\":\"x\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Usuario o contraseña incorrectos."));
    }

    @Test
    void loginSinTokenCsrfEsRechazado() throws Exception {
        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"t_admin\",\"password\":\"" + CLAVE + "\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void sinSesionLaApiResponde401EnJson() throws Exception {
        mvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.title").value("No autenticado"));
        mvc.perform(get("/api/estudiantes")).andExpect(status().isUnauthorized());
    }

    @Test
    void endpointCsrfEntregaElToken() throws Exception {
        // El nombre real de la cabecera (X-XSRF-TOKEN) se verifica contra el servidor
        // en ejecución con la colección de Postman: MockMvc sustituye el repositorio de tokens.
        mvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.headerName").isNotEmpty())
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void operacionConSesionPeroSinCsrfEsRechazada() throws Exception {
        MockHttpSession admin = login("t_admin");
        mvc.perform(post("/api/estudiantes").session(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nombres\":\"X\",\"apellidos\":\"Y\",\"email\":\"xy@unmsm.edu.pe\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void logoutInvalidaLaSesionYLuegoSeExigeLoginOtraVez() throws Exception {
        MockHttpSession sesion = login("t_est1");

        mvc.perform(post("/api/auth/logout").session(sesion).with(csrf()))
                .andExpect(status().isNoContent());

        assertThat(sesion.isInvalid()).isTrue();
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void laSesionExpiraPorInactividad() {
        Duration timeout = serverProperties.getServlet().getSession().getTimeout();
        assertThat(timeout).isEqualTo(Duration.ofMinutes(30));
        assertThat(serverProperties.getServlet().getSession().getCookie().getHttpOnly()).isTrue();
    }

    // ---------- Autorización por rol ----------

    @Test
    void soloElAdministradorGestionaEstudiantesDocentesYCursos() throws Exception {
        MockHttpSession admin = login("t_admin");
        MockHttpSession docente = login("t_doc1");
        MockHttpSession estudiante = login("t_est1");

        for (String url : new String[] {"/api/estudiantes", "/api/docentes", "/api/cursos"}) {
            mvc.perform(get(url).session(admin)).andExpect(status().isOk());
            mvc.perform(get(url).session(docente)).andExpect(status().isForbidden());
            mvc.perform(get(url).session(estudiante)).andExpect(status().isForbidden());
        }
    }

    @Test
    void cadaRolSoloAccedeASusPropiasRutas() throws Exception {
        mvc.perform(get("/api/docente/cursos").session(login("t_est1")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.title").value("Acceso denegado"));
        mvc.perform(get("/api/estudiante/cursos").session(login("t_doc1")))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/docente/cursos").session(login("t_admin")))
                .andExpect(status().isForbidden());
    }

    // ---------- Docente ----------

    @Test
    void docenteVeSoloSusCursos() throws Exception {
        mvc.perform(get("/api/docente/cursos").session(login("t_doc1")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].nombre").value("T Curso del docente 1"));
    }

    @Test
    void docenteRegistraCalificacionEnSuCurso() throws Exception {
        mvc.perform(post("/api/docente/matriculas/{id}/calificaciones", matriculaEst1.getId())
                        .session(login("t_doc1")).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"evaluacion\":\"Examen final\",\"nota\":17.5}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nota").value(17.5));

        assertThat(calificaciones.existsByMatriculaIdAndEvaluacionIgnoreCase(
                matriculaEst1.getId(), "examen final")).isTrue();
    }

    @Test
    void docenteNoPuedeCalificarNiVerAlumnosDeCursoAjeno() throws Exception {
        MockHttpSession doc1 = login("t_doc1");

        mvc.perform(post("/api/docente/matriculas/{id}/calificaciones", matriculaEst2.getId())
                        .session(doc1).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"evaluacion\":\"Examen final\",\"nota\":20}"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/docente/cursos/{id}/alumnos", cursoDoc2.getId()).session(doc1))
                .andExpect(status().isForbidden());

        assertThat(calificaciones.existsByMatriculaIdAndEvaluacionIgnoreCase(
                matriculaEst2.getId(), "Examen final")).isFalse();
    }

    @Test
    void notaFueraDeRangoDevuelve400() throws Exception {
        mvc.perform(post("/api/docente/matriculas/{id}/calificaciones", matriculaEst1.getId())
                        .session(login("t_doc1")).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"evaluacion\":\"Examen final\",\"nota\":25}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.nota").value("La nota máxima es 20"));
    }

    // ---------- Estudiante ----------

    @Test
    void estudianteVeSoloSusCursosYCalificaciones() throws Exception {
        mvc.perform(get("/api/estudiante/cursos").session(login("t_est2")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].curso").value("T Curso del docente 2"))
                .andExpect(jsonPath("$[0].docente").value("Lucía Salazar"))
                .andExpect(jsonPath("$[0].calificaciones[0].nota").value(15.0));

        mvc.perform(get("/api/estudiante/cursos").session(login("t_est1")))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].curso").value("T Curso del docente 1"))
                .andExpect(jsonPath("$[0].calificaciones", hasSize(0)));
    }
}
