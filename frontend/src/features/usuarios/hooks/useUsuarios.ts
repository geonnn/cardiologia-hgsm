import { useEffect, useState } from 'react'
import { useApiQuery } from '@/hooks/useApiQuery'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useFiltrosPersistidos } from '@/hooks/useFiltrosPersistidos'
import { esRangoFechasInvalido } from '@/lib/fechas'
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
const CLAVE_FILTROS = 'usuarios'

interface FiltrosUsuariosPersistidos {
  nombre: string
  apellido: string
  email: string
  fechaDesde: string
  fechaHasta: string
  orden: OrdenUsuarios
  page: number
}

const FILTROS_INICIALES: FiltrosUsuariosPersistidos = {
  nombre: '',
  apellido: '',
  email: '',
  fechaDesde: '',
  fechaHasta: '',
  orden: ORDEN_INICIAL,
  page: 1,
}

const ORDENES_VALIDOS = new Set<OrdenUsuarios>([
  'ApellidoAsc',
  'ApellidoDesc',
  'FechaCargaDesc',
  'FechaCargaAsc',
])

const normalizarFiltros = (cargado: FiltrosUsuariosPersistidos): FiltrosUsuariosPersistidos => ({
  nombre: typeof cargado.nombre === 'string' ? cargado.nombre : FILTROS_INICIALES.nombre,
  apellido: typeof cargado.apellido === 'string' ? cargado.apellido : FILTROS_INICIALES.apellido,
  email: typeof cargado.email === 'string' ? cargado.email : FILTROS_INICIALES.email,
  fechaDesde:
    typeof cargado.fechaDesde === 'string' ? cargado.fechaDesde : FILTROS_INICIALES.fechaDesde,
  fechaHasta:
    typeof cargado.fechaHasta === 'string' ? cargado.fechaHasta : FILTROS_INICIALES.fechaHasta,
  orden: ORDENES_VALIDOS.has(cargado.orden) ? cargado.orden : FILTROS_INICIALES.orden,
  page:
    typeof cargado.page === 'number' && Number.isInteger(cargado.page) && cargado.page >= 1
      ? cargado.page
      : 1,
})

/**
 * Estado del panel de usuarios contra UsuariosController:
 * listado paginado (RF-08) con orden (08.1), rango de fecha de carga (08.2) y búsqueda combinada (08.3),
 * y las acciones de alta (RF-02), cambio de contraseña (RF-07) y baja (RF-09).
 */
export function useUsuarios() {
  const [filtros, actualizarFiltros, limpiarFiltros] = useFiltrosPersistidos(
    CLAVE_FILTROS,
    FILTROS_INICIALES,
    normalizarFiltros,
  )
  const { nombre, apellido, email, fechaDesde, fechaHasta, orden, page } = filtros
  const [version, setVersion] = useState(0)

  // Espera a que el usuario deje de tipear antes de consultar. Se debouncea un string (y no un objeto)
  // para que el valor sea estable entre renders.
  const busquedaJson = useDebouncedValue(
    JSON.stringify({ nombre: nombre.trim(), apellido: apellido.trim(), email: email.trim() }),
    300,
  )
  const busqueda = JSON.parse(busquedaJson) as { nombre: string; apellido: string; email: string }

  const rangoFechasInvalido = esRangoFechasInvalido(fechaDesde, fechaHasta)

  const usuariosQuery = useApiQuery<PaginatedList<Usuario>>(
    listarUsuariosRequest({ page, pageSize: PAGE_SIZE, orden, fechaDesde, fechaHasta, ...busqueda }),
    { deps: [version], enabled: !rangoFechasInvalido },
  )
  const rolesQuery = useApiQuery<string[]>(listarRolesRequest())

  const totalPages = Math.max(1, usuariosQuery.data?.totalPages ?? 1)

  useEffect(() => {
    if (usuariosQuery.data && page > totalPages) {
      actualizarFiltros({ page: totalPages })
    }
  }, [usuariosQuery.data, page, totalPages, actualizarFiltros])

  const setNombre = (valor: string) => actualizarFiltros({ nombre: valor, page: 1 })
  const setApellido = (valor: string) => actualizarFiltros({ apellido: valor, page: 1 })
  const setEmail = (valor: string) => actualizarFiltros({ email: valor, page: 1 })
  const setFechaDesde = (valor: string) => actualizarFiltros({ fechaDesde: valor, page: 1 })
  const setFechaHasta = (valor: string) => actualizarFiltros({ fechaHasta: valor, page: 1 })
  const setOrden = (valor: OrdenUsuarios) => actualizarFiltros({ orden: valor, page: 1 })
  const setPage = (nuevaPagina: number) => actualizarFiltros({ page: Math.max(1, nuevaPagina) })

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
    setNombre,
    apellido,
    setApellido,
    email,
    setEmail,
    fechaDesde,
    setFechaDesde,
    fechaHasta,
    setFechaHasta,
    orden,
    setOrden,
    page,
    setPage,
    limpiarFiltros,
    tieneFiltrosActivos,
    roles: rolesQuery.data ?? [],
    usuarios: usuariosQuery.data?.items ?? [],
    totalCount: usuariosQuery.data?.totalCount ?? 0,
    totalPages,
    cargandoInicial: !rangoFechasInvalido && usuariosQuery.cargando && usuariosQuery.data === undefined,
    actualizando: usuariosQuery.cargando && usuariosQuery.data !== undefined,
    error: rangoFechasInvalido ? null : usuariosQuery.error,
    recargar,
    crear,
    cambiarPassword,
    eliminar,
  }
}
