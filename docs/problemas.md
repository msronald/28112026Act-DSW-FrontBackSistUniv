# Problemas encontrados y soluciones

Registro de los problemas que aparecieron durante el desarrollo y cómo se resolvieron.

## P1. Workflow de CI no se ejecutaba

**Causa:** El job de frontend usaba hashFiles() en su condición if; GitHub Actions no permite esa función a nivel de job y descarta el workflow completo.

**Solución:** Se eliminó la condición.

## P2. Pruebas de componentes encontraban elementos duplicados

**Causa:** Sin la opción globals de Vitest, Testing Library no limpia el DOM entre pruebas.

**Solución:** Se agregó cleanup() en afterEach en src/test/setup.js.

## P3. El backend no arrancaba al agregar Spring Security

**Causa:** Al inyectar CorsConfigurationSource como parámetro había dos beans candidatos (el propio y mvcHandlerMappingIntrospector).

**Solución:** Se usa .cors(Customizer.withDefaults()), que toma el bean llamado corsConfigurationSource.

## P4. La prueba del endpoint CSRF recibía la cabecera X-CSRF-TOKEN en lugar de X-XSRF-TOKEN

**Causa:** En las pruebas con MockMvc el repositorio de tokens no es el mismo que usa el servidor real.

**Solución:** Se fijó el nombre de la cabecera en la configuración y se verifica contra el servidor en ejecución con Postman/Newman en la CI.

## P5. El PDF pide useState para almacenar los estudiantes y useReducer para agregar y eliminar

**Causa:** Usar ambos sobre la misma lista crearía dos copias del estado que podrían contradecirse.

**Solución:** En el Bloque A la lista se manejó con useState; en el Bloque B se migró a useReducer (commit separado). La lista queda con una sola fuente de verdad y useState se usa para el formulario, la búsqueda y los estados de carga, error y éxito.

## P6. fetch() no reporta como error las respuestas 400, 404 o 500

**Causa:** fetch() solo rechaza la promesa ante fallos de red; un 4xx/5xx llega como respuesta normal.

**Solución:** El cliente services/http.js revisa response.ok, lee el ProblemDetail del backend y lanza un ApiError con el mensaje y los errores por campo. Los fallos de red se traducen a un mensaje comprensible.

## P7. Riesgo de que la cookie de sesión no viaje al desplegar frontend y backend por separado

**Causa:** Con SameSite=Lax el navegador no envía la cookie entre sitios distintos.

**Solución:** En producción el build de React se sirve desde el mismo Spring Boot (un solo dominio). En desarrollo localhost:5173 y localhost:8080 son el mismo sitio, por lo que la cookie sí viaja.

## P8. Mensajes de error 500 ante credenciales inválidas o accesos denegados dentro de los controladores

**Causa:** El manejador global de excepciones capturaba también las excepciones de Spring Security.

**Solución:** Se agregaron manejadores específicos: AuthenticationException devuelve 401 y AccessDeniedException devuelve 403, siempre con un mensaje genérico.
