package pe.edu.unmsm.sistuniv.config;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * En producción el frontend compilado se sirve desde el mismo backend (src/main/resources/static).
 * Las rutas de React (/login, /admin/..., etc.) se redirigen a index.html para que las resuelva
 * React Router. Así frontend y API comparten dominio y la cookie de sesión funciona sin CORS.
 */
@Controller
public class SpaController {

    @GetMapping({"/", "/login", "/no-autorizado", "/admin/**", "/docente/**", "/estudiante/**"})
    public String index() {
        return "forward:/index.html";
    }
}
