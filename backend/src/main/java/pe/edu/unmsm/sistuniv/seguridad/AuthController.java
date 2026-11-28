package pe.edu.unmsm.sistuniv.seguridad;

import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.logout.CookieClearingLogoutHandler;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import pe.edu.unmsm.sistuniv.seguridad.dto.LoginRequest;
import pe.edu.unmsm.sistuniv.seguridad.dto.UsuarioActual;

/** Inicio de sesión, cierre de sesión y consulta del usuario autenticado. */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository contextRepository;
    private final UsuarioActualService usuarioActualService;

    public AuthController(AuthenticationManager authenticationManager,
                          SecurityContextRepository contextRepository,
                          UsuarioActualService usuarioActualService) {
        this.authenticationManager = authenticationManager;
        this.contextRepository = contextRepository;
        this.usuarioActualService = usuarioActualService;
    }

    /**
     * Entrega el token CSRF. El frontend lo envía en la cabecera X-XSRF-TOKEN
     * en cada POST, PUT o DELETE.
     */
    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken token) {
        return Map.of("headerName", token.getHeaderName(), "token", token.getToken());
    }

    @PostMapping("/login")
    public UsuarioActual login(@Valid @RequestBody LoginRequest req,
                               HttpServletRequest request, HttpServletResponse response) {
        // Lanza BadCredentialsException (→ 401) si el usuario o la contraseña no coinciden.
        Authentication auth = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(req.username(), req.password()));

        // Protección contra fijación de sesión: si ya existía una sesión, cambia su identificador.
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }

        // Guarda la autenticación en la sesión del servidor (HttpSession → cookie JSESSIONID).
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(auth);
        SecurityContextHolder.setContext(context);
        contextRepository.saveContext(context, request, response);

        return usuarioActualService.de(auth.getName());
    }

    @GetMapping("/me")
    public UsuarioActual me(Authentication auth) {
        return usuarioActualService.de(auth.getName());
    }

    /** Invalida la sesión en el servidor y pide al navegador borrar la cookie. */
    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request, HttpServletResponse response,
                                       Authentication auth) {
        new SecurityContextLogoutHandler().logout(request, response, auth);
        new CookieClearingLogoutHandler("JSESSIONID").logout(request, response, auth);
        return ResponseEntity.noContent().build();
    }
}
