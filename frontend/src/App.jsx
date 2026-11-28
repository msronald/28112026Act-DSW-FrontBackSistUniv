import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { AuthProvider, inicioSegunRol, useAuth } from './context/AuthContext'
import CursosPage from './pages/admin/CursosPage'
import DocentesPage from './pages/admin/DocentesPage'
import EstudiantesPage from './pages/admin/EstudiantesPage'
import DocentePage from './pages/docente/DocentePage'
import EstudiantePage from './pages/estudiante/EstudiantePage'
import LoginPage from './pages/LoginPage'
import NoAutorizadoPage from './pages/NoAutorizadoPage'
import ProtectedRoute from './routes/ProtectedRoute'

function Inicio() {
  const { usuario } = useAuth()
  return <Navigate to={inicioSegunRol(usuario.rol)} replace />
}

export function Rutas() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Inicio />} />
        <Route path="admin" element={<ProtectedRoute roles={['ADMIN']} />}>
          <Route path="estudiantes" element={<EstudiantesPage />} />
          <Route path="docentes" element={<DocentesPage />} />
          <Route path="cursos" element={<CursosPage />} />
        </Route>
        <Route path="docente" element={<ProtectedRoute roles={['DOCENTE']}><DocentePage /></ProtectedRoute>} />
        <Route path="estudiante" element={<ProtectedRoute roles={['ESTUDIANTE']}><EstudiantePage /></ProtectedRoute>} />
        <Route path="no-autorizado" element={<NoAutorizadoPage />} />
        <Route path="*" element={<Inicio />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Rutas />
      </AuthProvider>
    </BrowserRouter>
  )
}
