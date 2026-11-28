package pe.edu.unmsm.sistuniv.seguridad;

import java.io.IOException;

import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;

import com.fasterxml.jackson.databind.ObjectMapper;

/** Respuestas 401/403 en JSON (ProblemDetail) en lugar de páginas HTML o redirecciones. */
class RespuestasDeSeguridad {

    private final ObjectMapper mapper;

    RespuestasDeSeguridad(ObjectMapper mapper) {
        this.mapper = mapper;
    }

    void escribir(HttpServletResponse res, HttpStatus status, String titulo, String detalle) throws IOException {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(status, detalle);
        pd.setTitle(titulo);
        res.setStatus(status.value());
        res.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        res.setCharacterEncoding("UTF-8");
        mapper.writeValue(res.getOutputStream(), pd);
    }
}
