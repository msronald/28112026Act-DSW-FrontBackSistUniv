// Recorre la aplicación en un navegador y guarda capturas de cada funcionalidad.
import { chromium } from 'playwright'
import { execSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const APP = 'http://localhost:5173'
const OUT = process.env.OUT ?? '/tmp/capturas'
const PASS = process.env.APP_SEED_PASSWORD ?? 'Demo1234'
mkdirSync(OUT, { recursive: true })

const escapar = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')
function psql(sql) {
  return execSync(`psql -h localhost -U postgres -d sistuniv -c "${sql}"`, {
    env: { ...process.env, PGPASSWORD: 'postgres' },
  }).toString()
}
const CONSULTA = 'SELECT id, nombres, apellidos, email FROM estudiante ORDER BY id;'

const fase = process.argv[2] ?? 'ui'

if (fase === 'ui') {
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1280, height: 760 }, locale: 'es-PE' })
const page = await ctx.newPage()
page.on('dialog', (d) => d.accept())
const pausa = (ms = 400) => page.waitForTimeout(ms)
const foto = async (nombre, opciones = {}) => {
  await pausa()
  await page.screenshot({ path: `${OUT}/${nombre}.png`, ...opciones })
  console.log('captura', nombre)
}

async function terminal(nombre, titulo, texto, ancho = 1100) {
  const p = await ctx.newPage()
  await p.setViewportSize({ width: ancho, height: 200 })
  await p.setContent(`<html><body style="margin:0;background:#1e1e1e">
    <div style="background:#2d2d2d;color:#ccc;font:13px Segoe UI,sans-serif;padding:8px 14px">${escapar(titulo)}</div>
    <pre style="margin:0;padding:14px 16px;color:#e6e6e6;font:13px/1.45 Consolas,'DejaVu Sans Mono',monospace;white-space:pre-wrap">${escapar(texto)}</pre>
    </body></html>`)
  await p.screenshot({ path: `${OUT}/${nombre}.png`, fullPage: true })
  await p.close()
  console.log('captura', nombre)
}

async function login(usuario, clave = PASS) {
  await page.goto(`${APP}/login`)
  await page.getByLabel('Usuario').fill(usuario)
  await page.getByLabel('Contraseña').fill(clave)
  await page.getByRole('button', { name: 'Ingresar' }).click()
}
async function logout() {
  await page.getByRole('button', { name: 'Cerrar sesión' }).click()
  await page.getByRole('heading', { name: 'Iniciar sesión' }).waitFor()
}
const fila = (texto) => page.locator('tr', { hasText: texto })

// ---------- Inicio de sesión ----------
await page.goto(`${APP}/admin/estudiantes`)
await page.getByRole('heading', { name: 'Iniciar sesión' }).waitFor()
await foto('01-login')
await login('admin', 'incorrecta')
await page.getByText('Usuario o contraseña incorrectos.').waitFor()
await foto('02-login-error')

// ---------- Estado de carga (respuesta demorada a propósito) ----------
await page.route('**/api/estudiantes', async (r) => { await new Promise((s) => setTimeout(s, 2500)); await r.continue() })
await login('admin')
await page.getByText('Cargando estudiantes…').waitFor()
await foto('03-cargando')
await page.unroute('**/api/estudiantes')
await page.getByText('Torres Quispe').waitFor()
await foto('04-admin-estudiantes')
writeFileSync(`${OUT}/psql-inicial.txt`, psql(CONSULTA))

// ---------- Cookies de la sesión ----------
const cookies = (await ctx.cookies('http://localhost:8080')).map((c) =>
  `${c.name.padEnd(12)} httpOnly=${String(c.httpOnly).padEnd(6)} sameSite=${c.sameSite.padEnd(5)} secure=${c.secure}  path=${c.path}`)
await terminal('05-cookies', 'Cookies almacenadas por el navegador para localhost:8080', cookies.join('\n'), 900)

// ---------- Registro ----------
await page.getByRole('button', { name: 'Registrar' }).click()
await foto('06-validacion')
await page.getByLabel('Nombres').fill('María')
await page.getByLabel('Apellidos').fill('Quispe Huamán')
await page.getByLabel('Email').fill('maria.quispe@unmsm.edu.pe')
await page.getByRole('button', { name: 'Registrar' }).click()
await page.getByText('Estudiante registrado correctamente.').waitFor()
await foto('07-registro-exito')
await terminal('08-psql-registro', 'psql: tabla estudiante después del registro', `sistuniv=# ${CONSULTA}\n${psql(CONSULTA)}`)

// Email duplicado
await page.getByLabel('Nombres').fill('Otra')
await page.getByLabel('Apellidos').fill('Persona')
await page.getByLabel('Email').fill('MARIA.QUISPE@unmsm.edu.pe')
await page.getByRole('button', { name: 'Registrar' }).click()
await page.getByText(/Ya existe un estudiante/).first().waitFor()
await foto('09-email-duplicado')
await page.getByRole('button', { name: 'Cerrar mensaje' }).click()
await page.getByLabel('Nombres').fill('')
await page.getByLabel('Apellidos').fill('')
await page.getByLabel('Email').fill('')

// ---------- Edición ----------
await fila('Quispe Huamán').getByRole('button', { name: 'Editar' }).click()
await page.getByRole('heading', { name: 'Editar estudiante' }).waitFor()
await page.getByLabel('Nombres').fill('María Fernanda')
await foto('10-edicion')
await page.getByRole('button', { name: 'Guardar cambios' }).click()
await page.getByText('Estudiante actualizado correctamente.').waitFor()
await foto('11-edicion-exito')
await terminal('12-psql-edicion', 'psql: tabla estudiante después de la modificación', `sistuniv=# ${CONSULTA}\n${psql(CONSULTA)}`)

// ---------- Búsqueda y contador ----------
await page.getByLabel('Buscar estudiante por nombre').fill('mar')
await foto('13-busqueda')
await page.getByLabel('Buscar estudiante por nombre').fill('')

// ---------- Eliminación ----------
await fila('Quispe Huamán').getByRole('button', { name: 'Eliminar' }).click()
await page.getByText('Estudiante eliminado correctamente.').waitFor()
await foto('14-eliminar-exito')
await terminal('15-psql-eliminacion', 'psql: tabla estudiante después de la eliminación', `sistuniv=# ${CONSULTA}\n${psql(CONSULTA)}`)

// ---------- Error de conexión ----------
await page.route('**/api/estudiantes', (r) => r.abort())
await page.reload()
await page.getByRole('button', { name: 'Reintentar' }).waitFor()
await foto('16-error-conexion')
await page.unroute('**/api/estudiantes')

// ---------- Docentes y cursos ----------
await page.getByRole('link', { name: 'Docentes' }).click()
await page.getByText('Ramírez Soto').waitFor()
await foto('17-admin-docentes')
await page.getByRole('link', { name: 'Cursos' }).click()
await fila('Desarrollo de Sistemas Web').getByRole('button', { name: 'Matrículas' }).click()
await page.getByRole('heading', { name: /Matrículas de Desarrollo/ }).waitFor()
await foto('18-admin-cursos-matriculas', { fullPage: true })
await logout()

// ---------- Docente ----------
await login('docente1')
await page.getByRole('button', { name: 'Desarrollo de Sistemas Web' }).click()
await page.getByText('Torres Quispe, Ana').first().waitFor()
await foto('19-docente-cursos')
await page.getByLabel('Alumno').selectOption({ label: 'Mendoza Rojas, Luis' })
await page.getByLabel('Evaluación').fill('Examen final')
await page.getByLabel('Nota').fill('17')
await page.getByRole('button', { name: 'Registrar nota' }).click()
await page.getByText('Calificación registrada correctamente.').waitFor()
await foto('20-docente-nota-registrada')
await page.goto(`${APP}/admin/cursos`)
await page.getByRole('heading', { name: 'Acceso no autorizado' }).waitFor()
await foto('21-docente-no-autorizado')
await page.goto(`${APP}/docente`)
await logout()

// ---------- Estudiante ----------
await login('estudiante2')
await page.getByText('Desarrollo de Sistemas Web').waitFor()
await foto('22-estudiante-notas')
await page.goto(`${APP}/admin/estudiantes`)
await page.getByRole('heading', { name: 'Acceso no autorizado' }).waitFor()
await foto('23-estudiante-no-autorizado')

// ---------- Cierre de sesión ----------
await page.goto(`${APP}/estudiante`)
await logout()
await foto('24-logout')
await page.goto(`${APP}/estudiante`)
await page.getByRole('heading', { name: 'Iniciar sesión' }).waitFor()
await foto('25-tras-logout-redirige-login')

// ---------- Expiración de sesión (SESSION_TIMEOUT=1m) ----------
await login('docente1')
await page.getByRole('button', { name: 'Desarrollo de Sistemas Web' }).waitFor()
console.log('esperando la expiración de la sesión…')
await page.waitForTimeout(75_000)
await page.getByRole('button', { name: 'Desarrollo de Sistemas Web' }).click()
await page.getByText('Su sesión expiró. Inicie sesión nuevamente.').waitFor()
await foto('26-sesion-expirada')

await browser.close()


}

if (fase === 'terminal') {

const b2 = await chromium.launch()
const c2 = await b2.newContext({ viewport: { width: 1100, height: 400 } })
const pg2 = await c2.newPage()
async function term2(nombre, titulo, texto) {
  await pg2.setContent(`<html><body style="margin:0;background:#1e1e1e">
    <div style="background:#2d2d2d;color:#ccc;font:13px Segoe UI,sans-serif;padding:8px 14px">${escapar(titulo)}</div>
    <pre style="margin:0;padding:14px 16px;color:#e6e6e6;font:12.5px/1.45 Consolas,'DejaVu Sans Mono',monospace;white-space:pre-wrap">${escapar(texto)}</pre></body></html>`)
  await pg2.screenshot({ path: `${OUT}/${nombre}.png`, fullPage: true })
  console.log('captura', nombre)
}
const newman = readFileSync(process.env.NEWMAN_LOG, 'utf8').replace(/\r/g, '')
const bloques = newman.split(/\n(?=❏ )/)
const buscar = (t) => bloques.find((b) => b.startsWith(`❏ ${t}`)) ?? ''
const resumen = newman.slice(newman.lastIndexOf('┌'))
await term2('27-postman-sin-sesion', 'newman run sistuniv.postman_collection.json  (carpeta 1)', buscar('1.'))
await term2('28-postman-crud', 'newman run sistuniv.postman_collection.json  (carpeta 2)', buscar('2.'))
await term2('29-postman-docente', 'newman run sistuniv.postman_collection.json  (carpeta 3)', buscar('3.'))
await term2('30-postman-estudiante', 'newman run sistuniv.postman_collection.json  (carpeta 4)', buscar('4.'))
await term2('31-postman-resumen', 'newman run sistuniv.postman_collection.json  (resumen)', resumen)
const notas = psql('SELECT c.nombre AS curso, e.apellidos AS alumno, k.evaluacion, k.nota FROM calificacion k JOIN matricula m ON m.id = k.matricula_id JOIN curso c ON c.id = m.curso_id JOIN estudiante e ON e.id = m.estudiante_id ORDER BY k.id;')
await term2('32-psql-calificaciones', 'psql: calificaciones registradas', notas)
const usuarios = psql('SELECT id, username, rol, left(password_hash, 29) AS password_hash FROM usuario ORDER BY id;')
await term2('33-psql-usuarios', 'psql: usuarios y roles (contraseñas guardadas con BCrypt)', usuarios)
await b2.close()

}
