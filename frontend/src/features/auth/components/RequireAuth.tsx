import { Navigate, Outlet, useLocation } from 'react-router'
import { esSalidaExplicita, useSesion } from '@/lib/sesion'

/**
 * Protege las rutas hijas: sin sesión (o si se cierra/vence mientras se usa la app) redirige a /login,
 * recordando la página pedida para volver a ella después de ingresar (salvo cierre de sesión explícito).
 */
export function RequireAuth() {
  const sesion = useSesion()
  const location = useLocation()

  if (!sesion) {
    if (esSalidaExplicita()) return <Navigate to="/login" replace />
    const desde = location.pathname + location.search
    return <Navigate to="/login" replace state={{ desde }} />
  }

  return <Outlet />
}
