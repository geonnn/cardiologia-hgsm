import { Navigate, Outlet, useLocation } from 'react-router'
import { useSesion } from '@/lib/sesion'

/**
 * Protege las rutas hijas: sin sesión (o si se cierra/vence mientras se usa la app) redirige a /login,
 * recordando la página pedida para volver a ella después de ingresar.
 */
export function RequireAuth() {
  const sesion = useSesion()
  const location = useLocation()

  if (!sesion) {
    const desde = location.pathname + location.search
    return <Navigate to="/login" replace state={{ desde }} />
  }

  return <Outlet />
}
