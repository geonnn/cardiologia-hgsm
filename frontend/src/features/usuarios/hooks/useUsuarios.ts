import { useState } from 'react'
import { useApiQuery } from '@/hooks/useApiQuery'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import {
  cambiarPasswordUsuario,
  crearUsuario,
  eliminarUsuario,
  listarRolesRequest,
  listarUsuariosRequest,
  type OrdenUsuarios,
  type PaginatedList,
  type Usuario,
} from '../api/usuariosApi'
import type { DatosNuevoUsuario } from '../validaciones'

const PAGE_SIZE = 10
const ORDEN_INICIAL: OrdenUsuarios = 'ApellidoAsc'

/**
 * Estado del panel de usuarios contra UsuariosController:
 * listado paginado (RF-08) con orden (08.1), rango de fecha de carga (08.2) y búsqueda combinada (08.3),
 * y las acciones de alta (RF-02), cambio de contraseña (RF-07) y baja (RF-09).
 */
export function useUsuarios() {
  const [nombre, setNombre] = useState('')
  const [apellido, setApellido] = useState('')
  const [email, setEmail] = useState('')
  const [fechaDesde, setFechaDesde] = useState('')
  const [fechaHasta, setFechaHasta] = useState('')
  const [orden, setOrden] = useState<OrdenUsuarios>(ORDEN_INICIAL)
  const [page, setPage] = useState(1)
  const [version, setVersion] = useState(0)

  // Espera a que el usuario deje de tipear antes de consultar. Se debouncea un string (y no un objeto)
  // para que el valor sea estable entre renders.
  const busquedaJson = useDebouncedValue(
    JSON.stringify({ nombre: nombre.trim(), apellido: apellido.trim(), email: email.trim() }),
    300,
  )
  const busqueda = JSON.parse(busquedaJson) as { nombre: string; apellido: string; email: string }

  const usuariosQuery = useApiQuery<PaginatedList<Usuario>>(
    listarUsuariosRequest({ page, pageSize: PAGE_SIZE, orden, fechaDesde, fechaHasta, ...busqueda }),
    { deps: [version] },
  )
  const rolesQuery = useApiQuery<string[]>(listarRolesRequest())

  /** Cambiar cualquier filtro vuelve a la primera página. */
  const conReinicioDePagina =
    <T,>(set: (valor: T) => void) =>
    (valor: T) => {
      set(valor)
      setPage(1)
    }

  const limpiarFiltros = () => {
    setNombre('')
    setApellido('')
    setEmail('')
    setFechaDesde('')
    setFechaHasta('')
    setOrden(ORDEN_INICIAL)
    setPage(1)
  }

  const recargar = () => setVersion((v) => v + 1)

  const tieneFiltrosActivos = Boolean(
    nombre.trim() || apellido.trim() || email.trim() || fechaDesde || fechaHasta || orden !== ORDEN_INICIAL,
  )

  /** RF-02. Si la API rechaza (ej. correo duplicado), el error se propaga al formulario. */
  const crear = async (datos: DatosNuevoUsuario) => {
    const id = await crearUsuario(datos)
    recargar()
    return id
  }

  /** RF-07. Si la API rechaza, el error se propaga al formulario. */
  const cambiarPassword = (id: string, nueva: string, confirmacion: string) =>
    cambiarPasswordUsuario(id, nueva, confirmacion)

  /** RF-09. Si la API rechaza (ej. último administrador), el error se propaga. */
  const eliminar = async (id: string) => {
    await eliminarUsuario(id)
    // Si se borró el único usuario de la última página, volver a la anterior
    if (usuariosQuery.data?.items.length === 1 && page > 1) setPage(page - 1)
    recargar()
  }

  return {
    nombre,
    setNombre: conReinicioDePagina(setNombre),
    apellido,
    setApellido: conReinicioDePagina(setApellido),
    email,
    setEmail: conReinicioDePagina(setEmail),
    fechaDesde,
    setFechaDesde: conReinicioDePagina(setFechaDesde),
    fechaHasta,
    setFechaHasta: conReinicioDePagina(setFechaHasta),
    orden,
    setOrden: conReinicioDePagina(setOrden),
    page,
    setPage,
    limpiarFiltros,
    tieneFiltrosActivos,
    roles: rolesQuery.data ?? [],
    usuarios: usuariosQuery.data?.items ?? [],
    totalCount: usuariosQuery.data?.totalCount ?? 0,
    totalPages: Math.max(1, usuariosQuery.data?.totalPages ?? 1),
    cargandoInicial: usuariosQuery.cargando && usuariosQuery.data === undefined,
    actualizando: usuariosQuery.cargando && usuariosQuery.data !== undefined,
    error: usuariosQuery.error,
    recargar,
    crear,
    cambiarPassword,
    eliminar,
  }
}
