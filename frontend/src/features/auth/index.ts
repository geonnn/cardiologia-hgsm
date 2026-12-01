// API pública de la feature: importar desde '@/features/auth'.
export { LoginPage } from './pages/LoginPage'
export { RequireAuth } from './components/RequireAuth'
export { RequireRol } from './components/RequireRol'
export { cerrarSesion, iniciarSesion, type Credenciales } from './api/authApi'
export { useSesion, type Sesion, type UsuarioActual } from '@/lib/sesion'
