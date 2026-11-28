# Pruebas

Este documento registra las pruebas del sistema: las automáticas (con su resultado real) y las manuales que se evidencian con capturas.

## Resumen de la ejecución automática

Ejecución de referencia en GitHub Actions: [46157240487](https://github.com/msronald/28112026Act-DSW-FrontBackSistUniv/actions/runs/46157240487), commit `08646a0`, 28/11/2026.

| Conjunto | Herramienta | Resultado |
|---|---|---|
| Backend (unitarias + integración con PostgreSQL 16) | JUnit 5, Mockito, MockMvc, Spring Security Test | 31 pruebas, 0 fallos |
| Frontend | Vitest, Testing Library | 26 pruebas, 0 fallos |
| API contra el servidor en ejecución | Postman / Newman | 34 solicitudes, 55 verificaciones, 0 fallos |
| Imagen de producción | Docker | Construida y verificada |

Cómo repetirlas localmente: `cd backend && ./mvnw verify` (requiere la base `sistuniv_test`), `cd frontend && npm test` y la colección de `postman/` con el backend en ejecución.

## Casos de prueba automáticos

Prefijos: PB backend, PS seguridad, PF frontend, PA API con Postman, PD despliegue.

| ID | Objetivo | Precondiciones | Datos de entrada | Pasos | Resultado esperado | Resultado obtenido | Estado | Evidencia |
|---|---|---|---|---|---|---|---|---|
| PB-01 | Registrar estudiante (POST) | Sesión ADMIN | Ana Torres, ana.it@unmsm.edu.pe | POST /api/estudiantes | 201, cabecera Location, fila nueva en PostgreSQL | Igual al esperado | Aprobado | `EstudianteControllerTest.postCreaYPersisteEnPostgres` |
| PB-02 | Consultar estudiantes (GET lista y por id) | Estudiante creado | id generado | GET /api/estudiantes y /{id} | 200 con los datos | Igual al esperado | Aprobado | `EstudianteControllerTest.getListaYPorId` |
| PB-03 | Modificar estudiante (PUT) | Estudiante creado | nombres = Ana María | PUT /api/estudiantes/{id} | 200 y valor actualizado en la base | Igual al esperado | Aprobado | `EstudianteControllerTest.putActualiza` |
| PB-04 | Eliminar estudiante (DELETE) | Estudiante creado | id | DELETE dos veces | 204, ya no existe en la base; luego 404 | Igual al esperado | Aprobado | `EstudianteControllerTest.deleteEliminaYLuegoDevuelve404` |
| PB-05 | Validación de datos | Sesión ADMIN | nombres vacío, email inválido | POST | 400 con errores por campo (problem+json) | Igual al esperado | Aprobado | `EstudianteControllerTest.postInvalidoDevuelve400ConErroresPorCampo` |
| PB-06 | JSON mal formado | Sesión ADMIN | {nombres: | POST | 400 Solicitud mal formada | Igual al esperado | Aprobado | `EstudianteControllerTest.postJsonMalFormadoDevuelve400` |
| PB-07 | Email duplicado (sin distinguir mayúsculas) | Estudiante creado | ANA.IT@… | POST | 409 | Igual al esperado | Aprobado | `EstudianteControllerTest.postEmailDuplicadoDevuelve409` |
| PB-08 | Recurso inexistente sin detalles internos | — | id 999999 | GET | 404 sin traza | Igual al esperado | Aprobado | `EstudianteControllerTest.getInexistenteDevuelve404SinDetallesInternos` |
| PB-09 | CORS para el frontend | — | Origin localhost:5173 | OPTIONS (preflight) | 200 con Allow-Origin y Allow-Credentials | Igual al esperado | Aprobado | `EstudianteControllerTest.corsPermiteAlFrontendConCredenciales` |
| PB-10 | CORS rechaza otros orígenes | — | Origin sitio-malicioso.example | OPTIONS | 403 | Igual al esperado | Aprobado | `EstudianteControllerTest.corsRechazaOrigenDesconocido` |
| PB-11 | Reglas de negocio del servicio | Repositorio simulado | Varios | Pruebas unitarias con Mockito | Normaliza email, rechaza duplicados, 404 en inexistentes | Igual al esperado | Aprobado | `EstudianteServiceTest (5 pruebas)` |
| PS-01 | Login válido crea sesión | Usuario DOCENTE en la base | t_doc1 / clave | POST /api/auth/login y GET /me | 200; sesión con SecurityContext; /me devuelve rol y nombre | Igual al esperado | Aprobado | `SeguridadTest.loginValidoCreaSesionYMeDevuelveElUsuario` |
| PS-02 | Login inválido | Usuario existente | contraseña incorrecta / usuario inexistente | POST /api/auth/login | 401 con el mismo mensaje genérico | Igual al esperado | Aprobado | `SeguridadTest.loginConContrasenaIncorrectaDevuelve401, loginConUsuarioInexistenteDevuelveElMismo401` |
| PS-03 | Protección CSRF | — | Sin cabecera X-XSRF-TOKEN | POST login y POST estudiante con sesión | 403 | Igual al esperado | Aprobado | `SeguridadTest.loginSinTokenCsrfEsRechazado, operacionConSesionPeroSinCsrfEsRechazada` |
| PS-04 | Acceso sin sesión | — | — | GET /api/auth/me, /api/estudiantes | 401 en JSON | Igual al esperado | Aprobado | `SeguridadTest.sinSesionLaApiResponde401EnJson` |
| PS-05 | Cierre de sesión | Sesión ESTUDIANTE | — | POST /api/auth/logout y GET /me | 204; sesión invalidada; luego 401 | Igual al esperado | Aprobado | `SeguridadTest.logoutInvalidaLaSesionYLuegoSeExigeLoginOtraVez` |
| PS-06 | Configuración de expiración | — | — | Leer configuración del servidor | Timeout 30 min, cookie HttpOnly | Igual al esperado | Aprobado | `SeguridadTest.laSesionExpiraPorInactividad` |
| PS-07 | Gestión solo para ADMIN | Sesiones de los 3 roles | — | GET estudiantes, docentes, cursos | ADMIN 200; DOCENTE y ESTUDIANTE 403 | Igual al esperado | Aprobado | `SeguridadTest.soloElAdministradorGestionaEstudiantesDocentesYCursos` |
| PS-08 | Rutas por rol | Sesiones de los 3 roles | — | Cruzar rutas de docente y estudiante | 403 Acceso denegado | Igual al esperado | Aprobado | `SeguridadTest.cadaRolSoloAccedeASusPropiasRutas` |
| PS-09 | Docente ve solo sus cursos | 2 docentes con cursos | — | GET /api/docente/cursos | Solo su curso | Igual al esperado | Aprobado | `SeguridadTest.docenteVeSoloSusCursos` |
| PS-10 | Docente registra calificación | Matrícula en su curso | Examen final, 17.5 | POST calificación | 201 y guardada en la base | Igual al esperado | Aprobado | `SeguridadTest.docenteRegistraCalificacionEnSuCurso` |
| PS-11 | Docente no accede a curso ajeno | Matrícula en curso de otro docente | nota 20 | POST calificación y GET alumnos | 403 y nada se guarda | Igual al esperado | Aprobado | `SeguridadTest.docenteNoPuedeCalificarNiVerAlumnosDeCursoAjeno` |
| PS-12 | Nota fuera de rango | Matrícula propia | nota 25 | POST calificación | 400 La nota máxima es 20 | Igual al esperado | Aprobado | `SeguridadTest.notaFueraDeRangoDevuelve400` |
| PS-13 | Estudiante ve solo lo suyo | 2 estudiantes en cursos distintos | — | GET /api/estudiante/cursos | Solo sus cursos y notas | Igual al esperado | Aprobado | `SeguridadTest.estudianteVeSoloSusCursosYCalificaciones` |
| PF-01 | Cliente HTTP | fetch simulado | — | POST/GET/400/500/204/error de red/401 | Serializa JSON, envía credenciales y CSRF, lanza ApiError, avisa sesión expirada | Igual al esperado | Aprobado | `http.test.js (7 pruebas)` |
| PF-02 | Formulario controlado | — | Campos vacíos, email inválido, datos válidos | Escribir y enviar | Valida, envía, limpia, muestra errores del backend | Igual al esperado | Aprobado | `EstudianteForm.test.jsx (4 pruebas)` |
| PF-03 | Reducer agregar/actualizar/eliminar | — | Lista de 2 estudiantes | Despachar acciones | Nuevo estado correcto sin mutar el anterior; filtro sin tildes | Igual al esperado | Aprobado | `estudiantesReducer.test.js (6 pruebas)` |
| PF-04 | Página de estudiantes | Servicio simulado | — | Cargar, buscar, registrar, eliminar, reintentar | Contador, filtro, mensajes de éxito/error y estados de carga | Igual al esperado | Aprobado | `EstudiantesPage.test.jsx (4 pruebas)` |
| PF-05 | Rutas protegidas y login | authService simulado | Usuarios de cada rol | Navegar, iniciar y cerrar sesión | Redirige al login; estudiante no ve rutas de admin; logout | Igual al esperado | Aprobado | `Rutas.test.jsx (5 pruebas)` |
| PA-01 | Colección Postman contra el servidor real | Backend en ejecución (perfil dev) y PostgreSQL | Usuarios de demostración | 34 solicitudes en 4 carpetas | 55 verificaciones: CRUD, 400/401/403/404/409, CSRF X-XSRF-TOKEN, cookie HttpOnly y SameSite=Lax, roles | Igual al esperado | Aprobado | `Job API de la CI (Newman)` |
| PA-02 | Cambios reflejados en PostgreSQL | Después de ejecutar la colección | — | SELECT sobre estudiante y calificacion | Se ven los datos y la calificación registrada por el docente | Igual al esperado | Aprobado | `Job API, paso Verificar datos en PostgreSQL` |
| PD-01 | Imagen de producción | Docker | APP_ADMIN_PASSWORD | Construir y ejecutar la imagen | Sirve index.html en / y en rutas de React, API protegida (401), crea administrador inicial | Igual al esperado | Aprobado | `Job Imagen de producción` |

## Casos de prueba manuales (con capturas)

Estos casos se ejecutaron con la aplicación completa en funcionamiento (backend con PostgreSQL y frontend compilado), recorriendo la interfaz en un navegador. Las capturas están en `docs/capturas/` y también se incluyen en el informe (`docs/informe.docx`). Para la prueba de expiración se configuró `SESSION_TIMEOUT=1m`.

| ID | Objetivo | Precondiciones | Datos de entrada | Pasos | Resultado esperado | Resultado obtenido | Estado | Evidencia |
|---|---|---|---|---|---|---|---|---|
| M-01 | Verificar GET con Postman | Backend en ejecución; colección importada | — | Ejecutar Obtener token CSRF, Login administrador y GET lista de estudiantes | 200 con la lista en JSON | Igual al esperado | Aprobado | `capturas/28-postman-crud.png` |
| M-02 | Registrar estudiante desde React | Sesión como admin | Datos nuevos | Completar el formulario y pulsar Registrar | Mensaje de éxito, aparece en la tabla, el contador aumenta | Igual al esperado | Aprobado | `capturas/07-registro-exito.png` |
| M-03 | Modificar estudiante desde React | Estudiante registrado | Cambiar nombres | Editar → Guardar cambios | Mensaje de éxito y tabla actualizada | Igual al esperado | Aprobado | `capturas/11-edicion-exito.png` |
| M-04 | Eliminar estudiante desde React | Estudiante registrado | — | Eliminar → confirmar | Mensaje de éxito; desaparece de la tabla | Igual al esperado | Aprobado | `capturas/14-eliminar-exito.png` |
| M-05 | Cambios reflejados en PostgreSQL | Tras M-02 a M-04 | — | En pgAdmin: SELECT * FROM estudiante ORDER BY id; | La base muestra el alta, el cambio y la baja | Igual al esperado | Aprobado | `capturas/08-psql-registro.png, 12-psql-edicion.png, 15-psql-eliminacion.png` |
| M-06 | Mensajes de error en la interfaz | Backend detenido o email duplicado | — | Registrar con el backend apagado / con email existente | Mensaje de conexión / mensaje de duplicado | Igual al esperado | Aprobado | `capturas/16-error-conexion.png, 09-email-duplicado.png` |
| M-07 | Buscador y contador | Varios estudiantes | Parte de un nombre | Escribir en el buscador | Se filtra la tabla y el contador indica Mostrando X de Y | Igual al esperado | Aprobado | `capturas/13-busqueda.png` |
| M-08 | Login por rol | Usuarios de demostración | admin, docente1, estudiante1 | Iniciar sesión con cada uno | Cada rol llega a su pantalla y ve solo su menú | Igual al esperado | Aprobado | `capturas/04-admin-estudiantes.png, 19-docente-cursos.png, 22-estudiante-notas.png` |
| M-09 | Acceso no autorizado | Sesión como estudiante1 | — | Escribir en la barra /admin/estudiantes | Página Acceso no autorizado; la API respondería 403 | Igual al esperado | Aprobado | `capturas/23-estudiante-no-autorizado.png, 21-docente-no-autorizado.png` |
| M-10 | Docente registra nota | Sesión como docente1 | Examen final, 15 | Mis cursos → curso → Registrar nota | Mensaje de éxito; el estudiante la ve al iniciar sesión | Igual al esperado | Aprobado | `capturas/20-docente-nota-registrada.png, 22-estudiante-notas.png` |
| M-11 | Cierre de sesión | Sesión iniciada | — | Cerrar sesión y luego ir atrás en el navegador | Vuelve al login; la sesión anterior ya no sirve | Igual al esperado | Aprobado | `capturas/24-logout.png, 25-tras-logout-redirige-login.png` |
| M-12 | Expiración de sesión | Backend con SESSION_TIMEOUT=1m | — | Iniciar sesión, esperar 2 minutos, realizar una acción | Aviso Su sesión expiró y redirección al login | Igual al esperado | Aprobado | `capturas/26-sesion-expirada.png` |
