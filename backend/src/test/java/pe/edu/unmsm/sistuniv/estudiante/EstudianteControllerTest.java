package pe.edu.unmsm.sistuniv.estudiante;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

/**
 * Pruebas de integración: HTTP → Controller → Service → Repository → PostgreSQL real.
 * Cada prueba se revierte al terminar (@Transactional).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
@WithMockUser(roles = "ADMIN")
class EstudianteControllerTest {

    private static final String ANA =
            "{\"nombres\":\"Ana\",\"apellidos\":\"Torres\",\"email\":\"ana.it@unmsm.edu.pe\"}";

    @Autowired
    MockMvc mvc;

    @Autowired
    EstudianteRepository repository;

    private long crearAna() throws Exception {
        String json = mvc.perform(post("/api/estudiantes").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(ANA))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return Long.parseLong(json.replaceAll(".*\"id\":(\\d+).*", "$1"));
    }

    @Test
    void postCreaYPersisteEnPostgres() throws Exception {
        long antes = repository.count();

        mvc.perform(post("/api/estudiantes").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(ANA))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", containsString("/api/estudiantes/")))
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.email").value("ana.it@unmsm.edu.pe"));

        assertThat(repository.count()).isEqualTo(antes + 1);
        assertThat(repository.existsByEmailIgnoreCase("ana.it@unmsm.edu.pe")).isTrue();
    }

    @Test
    void getListaYPorId() throws Exception {
        long id = crearAna();

        mvc.perform(get("/api/estudiantes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + id + ")]", hasSize(1)));
        mvc.perform(get("/api/estudiantes/{id}", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombres").value("Ana"));
    }

    @Test
    void postInvalidoDevuelve400ConErroresPorCampo() throws Exception {
        mvc.perform(post("/api/estudiantes").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nombres\":\"\",\"apellidos\":\"Torres\",\"email\":\"no-es-email\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(header().string("Content-Type", containsString("application/problem+json")))
                .andExpect(jsonPath("$.errors.nombres").exists())
                .andExpect(jsonPath("$.errors.email").exists());
    }

    @Test
    void postJsonMalFormadoDevuelve400() throws Exception {
        mvc.perform(post("/api/estudiantes").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{nombres:"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Solicitud mal formada"));
    }

    @Test
    void postEmailDuplicadoDevuelve409() throws Exception {
        crearAna();
        mvc.perform(post("/api/estudiantes").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(ANA.replace("ana.it@", "ANA.IT@")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("ana.it@unmsm.edu.pe")));
    }

    @Test
    void getInexistenteDevuelve404SinDetallesInternos() throws Exception {
        mvc.perform(get("/api/estudiantes/{id}", 999999))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.trace").doesNotExist());
    }

    @Test
    void putActualiza() throws Exception {
        long id = crearAna();
        mvc.perform(put("/api/estudiantes/{id}", id).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nombres\":\"Ana María\",\"apellidos\":\"Torres\",\"email\":\"ana.it@unmsm.edu.pe\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombres").value("Ana María"));

        assertThat(repository.findById(id)).get()
                .extracting(Estudiante::getNombres).isEqualTo("Ana María");
    }

    @Test
    void deleteEliminaYLuegoDevuelve404() throws Exception {
        long id = crearAna();
        mvc.perform(delete("/api/estudiantes/{id}", id).with(csrf())).andExpect(status().isNoContent());
        assertThat(repository.existsById(id)).isFalse();
        mvc.perform(delete("/api/estudiantes/{id}", id).with(csrf())).andExpect(status().isNotFound());
    }

    @Test
    void corsPermiteAlFrontendConCredenciales() throws Exception {
        mvc.perform(options("/api/estudiantes")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"))
                .andExpect(header().string("Access-Control-Allow-Credentials", "true"));
    }

    @Test
    void corsRechazaOrigenDesconocido() throws Exception {
        mvc.perform(options("/api/estudiantes")
                        .header("Origin", "http://sitio-malicioso.example")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isForbidden());
    }
}
