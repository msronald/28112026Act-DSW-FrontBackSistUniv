# Respuestas a las preguntas de evaluación

Las respuestas se apoyan en la implementación de este repositorio. Las rutas de archivo indican
dónde puede verse cada concepto en el código.

---

## Bloque A: Integración frontend y backend

### 1. ¿Qué función cumple `fetch()` en la integración frontend-backend?
`fetch()` es la API del navegador que envía solicitudes HTTP y devuelve una promesa con la
respuesta. Es el puente entre React y la API REST: con ella el frontend pide la lista de
estudiantes (GET), envía un registro nuevo (POST), lo modifica (PUT) o lo elimina (DELETE).

En el proyecto todas las llamadas pasan por `frontend/src/services/http.js`, que configura:
- el **método**, las **cabeceras** (`Content-Type: application/json`, el token CSRF) y el **cuerpo** serializado;
- `credentials: 'include'`, para que el navegador envíe la cookie de sesión al backend;
- el manejo de la respuesta.

Hay que tener en cuenta que `fetch()` **solo rechaza la promesa ante fallos de red**. Una
respuesta 400, 404 o 500 llega como respuesta "exitosa" con `response.ok === false`. Por eso
`http.js` revisa `response.ok`, lee el error JSON del backend y lanza un `ApiError` con el
mensaje que luego muestra la interfaz.

### 2. ¿Cuál es la diferencia entre una solicitud GET y una POST?

| | GET | POST |
|---|---|---|
| Propósito | Obtener un recurso | Enviar datos para crear un recurso o procesar una acción |
| Cuerpo | No lleva (los parámetros van en la URL) | Lleva los datos en el cuerpo (aquí, JSON) |
| Efecto en el servidor | No debería modificar nada (es *segura*) | Modifica el estado (crea un registro) |
| Idempotencia | Sí: repetirla da el mismo resultado | No: repetirla crea otro registro |
| Caché / historial | Puede guardarse en caché y en el historial | No se cachea por defecto |

En el proyecto, `GET /api/estudiantes` devuelve la lista (200) y `POST /api/estudiantes` crea un
estudiante y responde **201 Created** con la cabecera `Location`. Para modificar se usa PUT y
para borrar DELETE, como corresponde en REST. Como GET no modifica nada, Spring Security no le
exige token CSRF; a POST, PUT y DELETE sí.

### 3. ¿Qué función cumple `JSON.stringify()`?
Convierte un objeto de JavaScript en una cadena de texto con formato JSON. HTTP transporta texto,
no objetos: para enviar el formulario hay que serializarlo.

```js
JSON.stringify({ nombres: 'Ana', apellidos: 'Torres' })
// '{"nombres":"Ana","apellidos":"Torres"}'
```

En `http.js` se usa en `body: JSON.stringify(body)`, junto con la cabecera
`Content-Type: application/json`, para que Spring convierta ese texto en el `record
EstudianteRequest`. La operación inversa es `response.json()` (equivalente a `JSON.parse`), que
transforma la respuesta del servidor otra vez en un objeto.

### 4. ¿Por qué React no debe conectarse directamente a la base de datos?
React se ejecuta en el **navegador del usuario**, que es un entorno no confiable. Conectarse
directamente a PostgreSQL implicaría:
- **Exponer las credenciales** de la base: cualquiera podría leerlas en el código JavaScript descargado.
- **No poder aplicar reglas ni permisos**: el usuario podría ejecutar cualquier consulta, incluso
  borrar tablas o leer notas ajenas.
- **Saltarse las validaciones**: los datos llegarían sin controlar.
- **Acoplar la interfaz al esquema**: cualquier cambio en una tabla rompería el frontend.
- Además, los navegadores no pueden abrir conexiones TCP con el protocolo de PostgreSQL.

Por eso existe el backend como intermediario. En este proyecto, el Controller valida los DTO, el
Service aplica las reglas (email único, que el docente solo califique sus cursos) y Spring
Security verifica la sesión y el rol antes de que el Repository toque la base.

### 5. ¿Qué es CORS y por qué es necesario configurarlo?
CORS (*Cross-Origin Resource Sharing*) es el mecanismo con el que un servidor indica a los
navegadores qué **orígenes** (esquema + dominio + puerto) pueden leer sus respuestas. Por la
política del mismo origen, el navegador bloquea las respuestas de otro origen si el servidor no
las autoriza.

En desarrollo el frontend está en `http://localhost:5173` y la API en `http://localhost:8080`:
el puerto distinto los convierte en orígenes distintos. Sin configurar CORS, el navegador
mostraría el error de CORS aunque el backend haya respondido.

La configuración está en `SecurityConfig.corsConfigurationSource()`:
- origen permitido: `http://localhost:5173` (variable `FRONTEND_ORIGIN`);
- métodos GET, POST, PUT y DELETE; cabeceras `Content-Type` y `X-XSRF-TOKEN`;
- `allowCredentials(true)`, necesario para que viaje la cookie de sesión. Por eso no se puede
  usar el comodín `*` como origen.

Para métodos como PUT o DELETE, o con cabeceras personalizadas, el navegador envía antes una
solicitud **preflight** `OPTIONS`; las pruebas verifican que se acepta para el frontend y se
rechaza (403) para un origen desconocido. CORS lo aplica el navegador: no protege la API frente
a Postman o `curl`. Esa protección la dan la autenticación y la autorización.

### 6. ¿Qué ventajas ofrece centralizar las llamadas a las API en una carpeta `services`?
- **Un solo lugar para la configuración común**: URL base, cabeceras, `credentials`, token CSRF y
  manejo de errores están en `http.js`. Agregar CSRF en el Bloque C solo requirió cambiar ese archivo.
- **Componentes más simples**: `EstudiantesPage` llama a `estudiantesService.crear(datos)` sin
  saber de URLs ni de `fetch`.
- **Sin duplicación**: las rutas de la API están escritas una sola vez.
- **Manejo de errores uniforme**: todas las pantallas reciben el mismo tipo de error (`ApiError`).
- **Facilidad para probar**: en las pruebas se simula el servicio (`vi.mock`) o `fetch`, sin backend real.
- **Mantenimiento**: si cambia una ruta o la URL del servidor, se cambia en un solo archivo.

---

## Bloque B: Manejo de estado

### 1. ¿Qué es el estado en una aplicación frontend y cuál es su importancia?
El estado son los **datos que cambian mientras se usa la aplicación** y que determinan lo que se
ve en pantalla: la lista de estudiantes, lo escrito en el formulario, el texto del buscador, si
una solicitud está en curso o terminó con error. En React la interfaz es una función del estado:
al cambiarlo, el componente se vuelve a dibujar con los nuevos datos.

Su importancia está en que mantiene la interfaz **coherente con los datos**. Por ejemplo, tras
eliminar un estudiante en el backend, se despacha `ELIMINAR` y la lista, el buscador y el
contador se actualizan solos, sin manipular el DOM a mano. Organizarlo bien evita
inconsistencias: en el proyecto la lista filtrada y el contador se **calculan** a partir de la
lista, no se guardan como copias aparte.

### 2. ¿Qué diferencias existen entre props y state en React?

| | Props | State |
|---|---|---|
| Quién lo controla | El componente padre | El propio componente |
| ¿Se puede modificar? | No, es de solo lectura para el hijo | Sí, con su función de actualización |
| Para qué sirve | Pasar datos y funciones hacia abajo | Guardar datos que cambian con el tiempo |
| Efecto al cambiar | El hijo se vuelve a renderizar con valores nuevos | El componente se vuelve a renderizar |

En el proyecto, `EstudiantesPage` tiene en su **estado** la lista y el término de búsqueda, y se
los pasa como **props** a `EstudiantesList`, `Buscador` y `Contador`. Los hijos no modifican la
lista: reciben funciones como `onEditar` u `onEliminar` y avisan al padre para que él actualice
su estado.

### 3. ¿Para qué se utiliza el Hook `useState`?
Para que un componente funcional guarde un valor que persiste entre renderizados y cuyo cambio
provoca un nuevo renderizado. Devuelve el valor actual y una función para modificarlo:

```js
const [busqueda, setBusqueda] = useState('')
```

En el proyecto se usa en:
- campos controlados del formulario y errores de validación (`EstudianteForm`);
- término de búsqueda y estudiante en edición;
- estados de las solicitudes: `cargando`, `errorCarga`, `guardando`, `eliminandoId` y `mensaje`.

En el Bloque A también guardaba la lista de estudiantes; en el Bloque B esa lista pasó a `useReducer`.

Cuando el nuevo valor depende del anterior, se usa la forma funcional
(`setValores(v => ({ ...v, [name]: value }))`) para no trabajar con un valor desactualizado.

### 4. ¿Qué significa elevar el estado (*Lifting State Up*)?
Es mover un estado al **ancestro común más cercano** de los componentes que lo necesitan, para
que exista una sola fuente de verdad y todos queden sincronizados.

En el proyecto, el formulario, la lista, el buscador y el contador necesitan la misma
información. Si cada uno guardara su propia copia, el contador podría mostrar un número distinto
al de la tabla. Por eso el estado vive en `EstudiantesPage`:
- baja a los hijos como props (`estudiantes={filtrados}`, `total={estudiantes.length}`);
- los cambios suben mediante funciones (`onGuardar`, `onEliminar`, `onChange` del buscador).

Lo mismo ocurre con la autenticación: el usuario actual se eleva hasta `AuthProvider`, en la raíz.

### 5. ¿Cuál es la diferencia entre Context API y Redux Toolkit?

| | Context API | Redux Toolkit |
|---|---|---|
| Qué es | Mecanismo incluido en React para compartir valores sin pasar props por cada nivel | Librería externa para gestionar estado global con un *store* único |
| Lógica de actualización | La define el desarrollador (con `useState` o `useReducer`) | *Slices* con reducers y acciones generadas |
| Renderizados | Todo consumidor se vuelve a renderizar cuando cambia el valor | Selectores: solo se actualiza quien usa la parte que cambió |
| Herramientas | Ninguna adicional | DevTools, *time-travel*, middleware, RTK Query para datos del servidor |
| Cuándo conviene | Datos globales que cambian poco (usuario, tema, idioma) | Aplicaciones grandes con mucho estado compartido y actualizaciones frecuentes |

En este proyecto se usa **Context API** para la autenticación (`AuthContext`): el usuario cambia
solo al iniciar o cerrar sesión, y lo leen pocos componentes. Agregar Redux Toolkit no aportaba
nada para este tamaño y sumaba una dependencia.

### 6. ¿En qué situaciones resulta conveniente utilizar `useReducer`?
Cuando el estado tiene **varias formas de cambiar** o la siguiente versión depende de la anterior
con cierta lógica. `useReducer` reúne todas esas transiciones en una función pura
`(estado, acción) => nuevoEstado`. Conviene cuando:
- hay varias operaciones sobre los mismos datos (agregar, actualizar, eliminar, cargar);
- se quiere que la lógica sea **predecible y fácil de probar** sin renderizar componentes;
- varios valores del estado cambian juntos;
- el componente acumula demasiados `setX` dispersos.

En el proyecto, `estudiantesReducer` maneja `CARGAR`, `AGREGAR`, `ACTUALIZAR` y `ELIMINAR`. La
página solo despacha acciones (`dispatch({ type: 'ELIMINAR', payload: id })`) y el reducer se
prueba de forma aislada en `estudiantesReducer.test.js`, incluyendo que no muta el estado
anterior. Para valores simples e independientes (el texto del buscador) sigue siendo más claro
`useState`.

### 7. ¿Qué diferencia existe entre el estado de cliente y el estado de servidor?
- **Estado de cliente**: existe solo en el navegador y lo controla la interfaz. Por ejemplo, el
  texto del buscador, los campos del formulario, qué estudiante se está editando o si hay un
  mensaje visible. Es síncrono y siempre está actualizado.
- **Estado de servidor**: los datos persistidos en el backend (los estudiantes en PostgreSQL). El
  frontend solo tiene una **copia** que se obtiene de forma asíncrona, puede quedar
  desactualizada (otro usuario puede modificarla), necesita estados de carga y error, y su fuente
  de verdad es el servidor.

En el proyecto la lista del reducer es una copia del estado de servidor. Para sincronizarla:
- se carga con `GET` al montar la página;
- se modifica **después** de que el backend confirma la operación (se usa la respuesta del POST o
  PUT, con el `id` real);
- si la operación falla, la copia no cambia y se muestra el error;
- el botón *Reintentar* vuelve a consultar el servidor.

La sesión también es estado de servidor: React no la guarda en `localStorage`, sino que consulta
`/api/auth/me` al cargar.

---

## Bloque C: Autenticación y manejo de sesiones

### 1. ¿Por qué HTTP es considerado un protocolo sin estado?
Porque cada solicitud es **independiente**: el servidor no recuerda solicitudes anteriores y cada
una debe llevar toda la información necesaria para procesarse. Tras responder un login, el
servidor no "sabe" que la siguiente solicitud viene del mismo usuario.

Para mantener una sesión sobre HTTP hay que agregar el estado por fuera: el servidor genera un
identificador, lo envía en una **cookie**, y el navegador lo devuelve en cada solicitud
siguiente. En este proyecto, tras el login Spring Security guarda la autenticación en la
`HttpSession` y el navegador recibe `JSESSIONID`; cada `fetch` con `credentials: 'include'`
vuelve a enviar esa cookie, y así el servidor reconoce al usuario.

### 2. ¿Qué diferencia existe entre una cookie y una sesión administrada por el servidor?
- Una **cookie** es un pequeño dato que el servidor pide guardar al navegador (cabecera
  `Set-Cookie`) y que el navegador reenvía automáticamente al mismo sitio. Se guarda en el
  **cliente**.
- Una **sesión de servidor** es un espacio de memoria (o base de datos) en el **servidor** asociado
  a un usuario, donde se guarda su información (aquí, el `SecurityContext` con usuario y rol).

Se usan juntas: la cookie solo transporta el **identificador** de la sesión (`JSESSIONID`), no
los datos. Así el cliente no puede alterar su rol, porque el rol está en el servidor, y la sesión
se puede invalidar en cualquier momento desde el backend. Si se guardaran los datos en la cookie,
habría que firmarlos o cifrarlos, como hace JWT. La cookie del proyecto se configura como:
- `HttpOnly`: JavaScript no puede leerla;
- `SameSite=Lax`: no se envía en peticiones iniciadas desde otros sitios;
- `Secure` en producción: solo viaja por HTTPS.

### 3. ¿Cuáles son las diferencias entre `localStorage` y `sessionStorage`?

| | localStorage | sessionStorage |
|---|---|---|
| Duración | Permanente, hasta que se borre | Hasta cerrar la pestaña |
| Alcance | Todas las pestañas del mismo origen | Solo la pestaña que lo creó |
| Capacidad | ~5–10 MB por origen | ~5 MB por origen |
| Se envía al servidor | No | No |

Ambos guardan texto, solo son accesibles desde JavaScript del mismo origen y **son vulnerables a
XSS**: un script inyectado puede leerlos. Por eso este proyecto **no guarda la sesión ni tokens
en ninguno de los dos**. La sesión vive en una cookie `HttpOnly`, inaccesible para JavaScript, y
React guarda el token CSRF solo en memoria (variable del módulo `http.js`).

### 4. ¿Qué es JWT y cuál es su utilidad en una API REST?
JWT (*JSON Web Token*) es un formato de token compacto con tres partes en Base64URL separadas por
puntos: `cabecera.carga.firma`. La carga contiene *claims* (usuario, rol, fecha de expiración) y
la firma, hecha con una clave del servidor, permite comprobar que nadie la modificó. No está
cifrado: cualquiera puede leer su contenido.

En una API REST permite la **autenticación sin estado**: el servidor valida la firma en cada
solicitud (normalmente enviada en `Authorization: Bearer <token>`) sin guardar sesiones. Es útil
cuando hay varios servidores o microservicios, aplicaciones móviles o APIs consumidas por
terceros. La contrapartida es que un JWT es difícil de **revocar** antes de que expire y que,
guardado en `localStorage`, queda expuesto a XSS.

La actividad pide sesiones con cookies seguras, así que este proyecto **no usa JWT**: con la sesión
de servidor, cerrar sesión invalida el acceso al instante. JWT sería la alternativa si la API
tuviera que escalar sin estado compartido o ser usada por clientes que no son navegadores.

### 5. ¿Cuál es la diferencia entre OAuth 2.0 y OpenID Connect?
- **OAuth 2.0** es un protocolo de **autorización**: permite que una aplicación obtenga un *access
  token* para acceder a recursos de un usuario en otro servicio sin conocer su contraseña. Por
  ejemplo, una app que lee tu Google Drive. Responde a "¿qué puede hacer esta aplicación?", pero
  no define cómo saber **quién** es el usuario.
- **OpenID Connect (OIDC)** es una capa de **autenticación** construida sobre OAuth 2.0. Agrega un
  **ID Token** (un JWT con datos del usuario como `sub`, `email` y `name`), el endpoint `userinfo`
  y *scopes* estándar (`openid`, `profile`). Responde a "¿quién es el usuario?" y es lo que se usa
  en botones como "Iniciar sesión con Google" o con la cuenta institucional.

En resumen: OAuth 2.0 delega permisos; OIDC verifica la identidad usando OAuth 2.0. Este proyecto
usa autenticación propia con usuario y contraseña; integrar el login institucional de la
universidad se haría con OIDC (`spring-boot-starter-oauth2-client`).

### 6. ¿Qué es un ataque de secuestro de sesión (*Session Hijacking*)?
Es cuando un atacante obtiene el **identificador de sesión** de un usuario legítimo (la cookie
`JSESSIONID`) y lo usa para hacerse pasar por él, sin necesidad de su contraseña. Formas comunes
de robarlo:
- **XSS**: un script inyectado lee `document.cookie`;
- tráfico sin cifrar en una red pública (*sniffing*);
- **fijación de sesión**: el atacante hace que la víctima use un ID que él ya conoce.

Medidas aplicadas en este proyecto:
- cookie **`HttpOnly`**: JavaScript no puede leerla, lo que mitiga el robo por XSS;
- **`Secure`** en producción: la cookie solo viaja por HTTPS;
- **`SameSite=Lax`** y **token CSRF**: evitan que otro sitio use la sesión del usuario para hacer
  operaciones en su nombre;
- **cambio del ID de sesión al iniciar sesión** (`request.changeSessionId()`): previene la fijación;
- **expiración por inactividad** (30 minutos por defecto) e **invalidación al cerrar sesión**:
  reducen el tiempo en que una cookie robada sirve;
- React no guarda credenciales en `localStorage`.

### 7. ¿Por qué es importante invalidar una sesión cuando el usuario cierra sesión?
Porque si solo se borrara la cookie en el navegador o el estado en React, **la sesión seguiría
activa en el servidor**. Cualquiera que tuviera una copia del identificador podría seguir usándola
hasta que expire. Por ejemplo, alguien que la robó o que usa después la misma computadora en un
laboratorio. Cerrar sesión debe terminar el acceso de verdad.

En el proyecto, `POST /api/auth/logout`:
- invalida la `HttpSession` y limpia el `SecurityContext` en el servidor;
- pide al navegador borrar la cookie `JSESSIONID`;
- en React borra el usuario del contexto y redirige al login.

Las pruebas lo verifican: después del logout la sesión queda marcada como inválida y
`/api/auth/me` responde **401**. La colección de Postman comprueba lo mismo contra el servidor real.
