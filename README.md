# Sistema Universitario: React + Spring Boot + PostgreSQL

Aplicación web para gestionar estudiantes, docentes y cursos de una universidad. Integra un
frontend en **React (Vite)** con una **API REST en Spring Boot** y una base de datos **PostgreSQL**,
con autenticación por **sesión de servidor (cookie)** y control de acceso por roles.

| Rol | Puede |
|---|---|
| Administrador | Gestionar estudiantes, docentes, cursos y matrículas |
| Docente | Consultar sus cursos y alumnos, registrar calificaciones |
| Estudiante | Consultar sus cursos y calificaciones |

Documentación adicional:
- [docs/pruebas.md](docs/pruebas.md): casos de prueba y resultados
- [docs/problemas.md](docs/problemas.md): problemas encontrados y soluciones
- [docs/respuestas.md](docs/respuestas.md): respuestas a las preguntas de evaluación
- [docs/informe.docx](docs/informe.docx): informe técnico con capturas del sistema

---

## 1. Arquitectura

```
 Navegador (localhost:5173)                         Spring Boot (localhost:8080)
┌──────────────────────────────┐  fetch + cookie   ┌─────────────────────────────────────┐
│ React + Vite                 │  + X-XSRF-TOKEN   │ Spring Security                     │
│  pages/  → components/ props │ ────────────────► │  (sesión, CSRF, CORS, roles)        │
│  context/AuthContext         │                   │ Controller → Service → Repository   │
│  state/estudiantesReducer    │ ◄──────────────── │ DTO (record) · errores ProblemDetail│
│  services/http.js            │  JSON             │ Flyway (migraciones)                │
└──────────────────────────────┘                   └──────────────────┬──────────────────┘
                                                                      │ JDBC / JPA
                                                             PostgreSQL (sistuniv)
```

Decisiones principales:
- **Capas en el backend**: el Controller recibe y valida DTO, el Service aplica las reglas de
  negocio y el Repository (Spring Data JPA) accede a PostgreSQL. Las entidades JPA nunca se
  devuelven directamente.
- **Sesión de servidor con cookie**, no JWT: al iniciar sesión, Spring Security guarda la
  autenticación en la `HttpSession` y el navegador recibe la cookie `JSESSIONID`
  (`HttpOnly`, `SameSite=Lax` y `Secure` en producción). React no guarda credenciales.
- **CSRF**: como el navegador envía la cookie automáticamente, cada `POST/PUT/DELETE` debe llevar
  el token de la cabecera `X-XSRF-TOKEN`, que se obtiene de `GET /api/auth/csrf`.
- **La seguridad se aplica en el backend**: React oculta opciones según el rol, pero la API
  responde 401/403 aunque se llame directamente (por ejemplo, desde Postman).
- **Migraciones con Flyway** (`ddl-auto=validate`): el esquema SQL está versionado en
  `backend/src/main/resources/db/migration`.
- **En desarrollo** frontend y API corren en puertos distintos (por eso se configura CORS);
  **en producción** el build de React se sirve desde el mismo Spring Boot.

## 2. Tecnologías

| Capa | Tecnología |
|---|---|
| Backend | Java 21, Spring Boot 3.5 (Web, Data JPA, Validation, Security), Flyway, Maven Wrapper |
| Base de datos | PostgreSQL 14 o superior |
| Frontend | React 19, Vite, React Router, `fetch()` |
| Pruebas | JUnit 5, Mockito, MockMvc, Spring Security Test, Vitest, Testing Library, Postman/Newman |
| Integración continua | GitHub Actions (backend, frontend, API con Newman e imagen Docker) |

## 3. Estructura del proyecto

```
backend/
  src/main/java/pe/edu/unmsm/sistuniv/
    estudiante/   Entidad, DTO, Repository, Service y Controller de estudiantes
    docente/      Ídem para docentes
    curso/        Cursos y matrículas (administrador)
    academico/    Matrículas, calificaciones y vistas de docente/estudiante
    seguridad/    Usuarios, roles, Spring Security, login/logout
    common/error/ Manejo global de errores
    config/       Datos de demostración, administrador inicial, rutas del frontend
  src/main/resources/
    application.yml, application-prod.yml
    db/migration/ V1__crear_estudiante.sql, V2__usuarios_docentes_cursos.sql
frontend/
  src/
    services/     http.js (cliente fetch centralizado) y un servicio por recurso
    context/      AuthContext (estado de autenticación)
    state/        estudiantesReducer (useReducer)
    components/   Formulario, Lista, Buscador, Contador, Mensaje, Layout
    pages/        admin/, docente/, estudiante/, LoginPage, NoAutorizadoPage
    routes/       ProtectedRoute (rutas por rol)
postman/          Colección de Postman
docs/             Pruebas, problemas y respuestas
```

## 4. Modelo de datos

```
usuario 1──0..1 estudiante 1──* matricula *──1 curso *──0..1 docente 0..1──1 usuario
                                    │
                                    1──* calificacion
```

| Tabla | Columnas principales | Restricciones |
|---|---|---|
| `usuario` | username, password_hash (BCrypt), rol, activo | username único; rol ∈ {ADMIN, DOCENTE, ESTUDIANTE} |
| `estudiante` | nombres, apellidos, email, usuario_id | email único; cuenta opcional (1:1) |
| `docente` | nombres, apellidos, email, usuario_id | email único; cuenta opcional (1:1) |
| `curso` | nombre, docente_id | nombre único; al borrar el docente queda sin asignar |
| `matricula` | estudiante_id, curso_id | par único; se borra en cascada con el estudiante o el curso |
| `calificacion` | matricula_id, evaluacion, nota, registrada_en | nota entre 0 y 20; una por evaluación |

- Los datos personales están en `estudiante`/`docente`; `usuario` solo guarda credenciales y rol,
  así no se duplica información. El rol es una columna con `CHECK` porque cada usuario tiene
  exactamente uno y los roles son fijos.
- El email es la clave natural que permite rechazar duplicados (HTTP 409).
- Un docente imparte varios cursos (1:N) y un estudiante se matricula en varios cursos (N:M a
  través de `matricula`).

## 5. Instalación y ejecución

### Requisitos
- **JDK 21 o superior** (`java -version`). Maven no es necesario: se usa el wrapper incluido.
- **Node.js 20.19+ o 22.12+** (`node -v`).
- **PostgreSQL 14+**. En Windows: instalador de postgresql.org (incluye pgAdmin y `psql`).

### 5.1 Base de datos
Crear las bases (la de pruebas solo hace falta para ejecutar `mvnw verify`):

```sql
CREATE DATABASE sistuniv;
CREATE DATABASE sistuniv_test;
```

Las tablas las crea Flyway al iniciar el backend.

### 5.2 Variables de entorno
Copiar `backend/.env.example` como `backend/.env` y completar la contraseña de PostgreSQL.
`backend/.env` no se sube al repositorio.

| Variable | Valor por defecto | Uso |
|---|---|---|
| `DB_URL` | `jdbc:postgresql://localhost:5432/sistuniv` | Conexión JDBC |
| `DB_USERNAME` / `DB_PASSWORD` | `postgres` / `postgres` | Credenciales de PostgreSQL |
| `FRONTEND_ORIGIN` | `http://localhost:5173` | Origen permitido por CORS |
| `SESSION_TIMEOUT` | `30m` | Expiración de la sesión por inactividad |
| `APP_SEED_PASSWORD` | `Demo1234` | Contraseña de los usuarios de demostración (perfil dev) |
| `COOKIE_SECURE` | `false` (`true` en perfil prod) | Cookie solo por HTTPS |
| `APP_ADMIN_PASSWORD` | — | Perfil prod: crea el primer administrador si no hay usuarios |
| `PORT` | `8080` | Puerto del backend |

### 5.3 Backend
```bash
cd backend
./mvnw spring-boot:run        # Windows: .\mvnw.cmd spring-boot:run
```
La API queda en `http://localhost:8080`. La primera ejecución descarga Maven y las dependencias.

### 5.4 Frontend
```bash
cd frontend
npm install
npm run dev
```
Abrir `http://localhost:5173`.

### 5.5 Usuarios de demostración (perfil dev)
Se crean automáticamente la primera vez que arranca el backend con la base vacía.
Contraseña: la de `APP_SEED_PASSWORD` (por defecto `Demo1234`).

| Usuario | Rol | Datos |
|---|---|---|
| `admin` | Administrador | — |
| `docente1` | Docente | Carlos Ramírez Soto: Desarrollo de Sistemas Web, Ingeniería de Requisitos |
| `docente2` | Docente | Lucía Salazar Vega: Base de Datos II |
| `estudiante1` | Estudiante | Ana Torres Quispe |
| `estudiante2` | Estudiante | Luis Mendoza Rojas |

## 6. Endpoints REST

Todas las respuestas de error usan `application/problem+json` (`status`, `title`, `detail` y,
en validaciones, `errors` por campo). Los `POST/PUT/DELETE` requieren la cabecera `X-XSRF-TOKEN`.

| Método | Ruta | Rol | Respuesta |
|---|---|---|---|
| GET | `/api/auth/csrf` | público | 200 `{headerName, token}` |
| POST | `/api/auth/login` | público | 200 usuario · 401 credenciales inválidas |
| GET | `/api/auth/me` | autenticado | 200 usuario · 401 |
| POST | `/api/auth/logout` | público | 204 (invalida la sesión) |
| GET | `/api/estudiantes` | ADMIN | 200 lista |
| GET | `/api/estudiantes/{id}` | ADMIN | 200 · 404 |
| POST | `/api/estudiantes` | ADMIN | 201 + `Location` · 400 · 409 |
| PUT | `/api/estudiantes/{id}` | ADMIN | 200 · 400 · 404 · 409 |
| DELETE | `/api/estudiantes/{id}` | ADMIN | 204 · 404 |
| GET/POST/PUT/DELETE | `/api/docentes[/{id}]` | ADMIN | Igual que estudiantes |
| GET/POST/PUT/DELETE | `/api/cursos[/{id}]` | ADMIN | Igual; body `{nombre, docenteId}` |
| GET/POST | `/api/cursos/{id}/matriculas` | ADMIN | Lista / 201 · 409 si ya está matriculado |
| DELETE | `/api/cursos/{id}/matriculas/{matriculaId}` | ADMIN | 204 |
| GET | `/api/docente/cursos` | DOCENTE | Solo sus cursos |
| GET | `/api/docente/cursos/{id}/alumnos` | DOCENTE | Alumnos con notas · 403 si el curso no es suyo |
| POST | `/api/docente/matriculas/{id}/calificaciones` | DOCENTE | 201 · 400 · 403 si no es su curso · 409 |
| GET | `/api/estudiante/cursos` | ESTUDIANTE | Sus cursos con calificaciones |

Ejemplo: registrar un estudiante.
```http
POST /api/estudiantes
Content-Type: application/json
X-XSRF-TOKEN: <token>

{ "nombres": "Ana", "apellidos": "Torres", "email": "ana@unmsm.edu.pe" }
```
```json
201 Created
Location: http://localhost:8080/api/estudiantes/7
{ "id": 7, "nombres": "Ana", "apellidos": "Torres", "email": "ana@unmsm.edu.pe" }
```

## 7. Pruebas

```bash
cd backend && ./mvnw verify      # requiere la base sistuniv_test
cd frontend && npm test
```

**Postman**: importar `postman/sistuniv.postman_collection.json`, iniciar el backend y
ejecutar la colección completa (*Run collection*). La propia colección obtiene el token CSRF e
inicia sesión con cada rol. Con Newman:
```bash
npx newman run postman/sistuniv.postman_collection.json
```

Cada push a GitHub ejecuta automáticamente las pruebas del backend contra PostgreSQL, las del
frontend, la colección de Postman contra el servidor en ejecución y la construcción de la imagen
Docker (pestaña *Actions*). El detalle está en [docs/pruebas.md](docs/pruebas.md).

## 8. Despliegue

La imagen `Dockerfile` compila React, lo incluye en el JAR de Spring Boot y arranca con el
perfil `prod` (cookie `Secure`, sin datos de demostración):

```bash
docker build -t sistuniv .
docker run -p 8080:8080 -e DB_URL=... -e DB_USERNAME=... -e DB_PASSWORD=... \
  -e APP_ADMIN_PASSWORD=... sistuniv
```

En plataformas como Railway basta con desplegar el repositorio (detecta el `Dockerfile`), agregar
un PostgreSQL y definir `DB_URL=jdbc:postgresql://<PGHOST>:<PGPORT>/<PGDATABASE>`, `DB_USERNAME`,
`DB_PASSWORD` y `APP_ADMIN_PASSWORD`. El puerto se toma de `PORT`. Al servir frontend y API desde
el mismo dominio, la cookie de sesión funciona sin configurar CORS.

## 9. Limitaciones conocidas

- Las cuentas de usuario de docentes y estudiantes se crean con los datos de demostración o el
  administrador inicial; el administrador gestiona los datos académicos pero no crea cuentas.
- La eliminación es física: borrar un estudiante elimina en cascada sus matrículas y notas.
- No hay recuperación de contraseña ni límite de sesiones simultáneas por usuario.
- En desarrollo la cookie no es `Secure` porque se usa HTTP; en producción se exige HTTPS.
- La expiración de sesión la controla Tomcat con granularidad de minutos.
