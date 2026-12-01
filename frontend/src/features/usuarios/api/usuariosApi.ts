// Acceso a UsuariosController (api/usuarios). Sólo para el rol Administrador.
import type { AxiosRequestConfig } from 'axios'
import { api } from '@/lib/api'
import type { DatosNuevoUsuario } from '../validaciones'

/** UsuarioDto del backend. */
export interface Usuario {
  id: string
  nombre: string
  apellido: string
  email: string
  /** Instante ISO (DateTimeOffset) en que se dio de alta. Lo registra el backend (RF-02). */
  fechaCarga: string
  roles: string[]
}

export interface PaginatedList<T> {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasPreviousPage: boolean
  hasNextPage: boolean
}

/** RF-08.1 — enum OrdenUsuarios del backend. */
export type OrdenUsuarios = 'ApellidoAsc' | 'ApellidoDesc' | 'FechaCargaDesc' | 'FechaCargaAsc'

export interface FiltrosUsuarios {
  page?: number
  pageSize?: number
  orden?: OrdenUsuarios
  /** `YYYY-MM-DD`, inclusive (RF-08.2). */
  fechaDesde?: string
  /** `YYYY-MM-DD`, inclusive (RF-08.2). */
  fechaHasta?: string
  /** Criterios de búsqueda combinables con AND (RF-08.3). */
  email?: string
  nombre?: string
  apellido?: string
}

/** RF-08 — GET api/usuarios con orden, rango de fechas y búsqueda combinada. */
export const listarUsuariosRequest = (filtros: FiltrosUsuarios = {}): AxiosRequestConfig => ({
  method: 'get',
  url: '/usuarios',
  params: {
    page: filtros.page,
    pageSize: filtros.pageSize,
    orden: filtros.orden,
    fechaDesde: filtros.fechaDesde || undefined,
    fechaHasta: filtros.fechaHasta || undefined,
    email: filtros.email?.trim() || undefined,
    nombre: filtros.nombre?.trim() || undefined,
    apellido: filtros.apellido?.trim() || undefined,
  },
})

/** RF-02 — GET api/usuarios/roles: roles que se pueden asignar. */
export const listarRolesRequest = (): AxiosRequestConfig => ({ method: 'get', url: '/usuarios/roles' })

/** RF-02 — POST api/usuarios. 409 Usuario.EmailDuplicado si el correo ya existe. */
export async function crearUsuario(datos: DatosNuevoUsuario): Promise<string> {
  const { data } = await api.post<{ id: string }>('/usuarios', {
    nombre: datos.nombre.trim(),
    apellido: datos.apellido.trim(),
    email: datos.email.trim(),
    password: datos.password,
    rol: datos.rol,
  })
  return data.id
}

/** RF-07 — PUT api/usuarios/{id}/password. No pide la contraseña anterior. */
export async function cambiarPasswordUsuario(id: string, passwordNueva: string, confirmacionPassword: string) {
  await api.put(`/usuarios/${id}/password`, { passwordNueva, confirmacionPassword })
}

/** RF-09 — DELETE api/usuarios/{id}. 409 si es uno mismo o el último administrador. */
export async function eliminarUsuario(id: string) {
  await api.delete(`/usuarios/${id}`)
}
