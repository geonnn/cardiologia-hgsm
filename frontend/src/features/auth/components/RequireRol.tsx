import { Navigate, Outlet } from 'react-router'
import { esAdministrador, inicioSegunRol, useSesion } from '@/lib/sesion'

interface RequireRolProps {
  /**
   * - `administrador`: sólo el administrador (gestión de usuarios).
   * - `personal`: el resto del personal (funciones asistenciales); el administrador no tiene acceso.
   */
  permitido: 'administrador' | 'personal'
}

/**
 * Restringe las rutas hijas según el rol. Si el usuario no tiene acceso, lo lleva a su página de inicio:
 * el administrador a /usuarios y el resto del personal a /.
 * Va dentro de RequireAuth, así que siempre hay sesión.
 */
export function RequireRol({ permitido }: RequireRolProps) {
  const usuario = useSesion()?.usuario
  const admin = esAdministrador(usuario)
  const tieneAcceso = permitido === 'administrador' ? admin : !admin

  return tieneAcceso ? <Outlet /> : <Navigate to={inicioSegunRol(usuario)} replace />
}
