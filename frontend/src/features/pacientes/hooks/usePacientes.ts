import { useEffect, useState } from 'react'
import { useApiQuery } from '@/hooks/useApiQuery'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useFiltrosPersistidos } from '@/hooks/useFiltrosPersistidos'
import { esRangoFechasInvalido } from '@/lib/fechas'
import {
  listarFactoresDeRiesgoRequest,
  listarMotivosInternacionRequest,
  type FactorDeRiesgo,
  type MotivoInternacion,
} from '../api/catalogosApi'
import {
  listarPacientesRequest,
  type PacienteOrden,
  type PacienteResumen,
  type PaginatedList,
  type Sexo,
} from '../api/pacientesApi'

const PAGE_SIZE_FALLBACK = 10
const CLAVE_FILTROS = 'pacientes'

export type EstadoInternacionFiltro = 'todos' | 'activos' | 'sin_activa'

interface FiltrosPacientes {
  busqueda: string
  estadoInternacion: EstadoInternacionFiltro
  motivoId: number | undefined
  factorId: number | undefined
  sexo: Sexo | ''
  fechaCargaDesde: string
  fechaCargaHasta: string
  ordenarPor: PacienteOrden
  descendente: boolean
  page: number
}

const FILTROS_INICIALES: FiltrosPacientes = {
  busqueda: '',
  estadoInternacion: 'todos',
  motivoId: undefined,
  factorId: undefined,
  sexo: '',
  fechaCargaDesde: '',
  fechaCargaHasta: '',
  ordenarPor: 'Alfabetico',
  descendente: false,
  page: 1,
}

const ESTADOS_INTERNACION_VALIDOS = new Set<EstadoInternacionFiltro>(['todos', 'activos', 'sin_activa'])
const SEXOS_VALIDOS = new Set<Sexo | ''>(['', 'Masculino', 'Femenino'])
const ORDENES_VALIDOS = new Set<PacienteOrden>(['Alfabetico', 'FechaCarga', 'Edad'])

const normalizarFiltros = (cargado: FiltrosPacientes): FiltrosPacientes => ({
  busqueda: typeof cargado.busqueda === 'string' ? cargado.busqueda : FILTROS_INICIALES.busqueda,
  estadoInternacion: ESTADOS_INTERNACION_VALIDOS.has(cargado.estadoInternacion)
    ? cargado.estadoInternacion
    : FILTROS_INICIALES.estadoInternacion,
  motivoId:
    typeof cargado.motivoId === 'number' && Number.isInteger(cargado.motivoId)
      ? cargado.motivoId
      : undefined,
  factorId:
    typeof cargado.factorId === 'number' && Number.isInteger(cargado.factorId)
      ? cargado.factorId
      : undefined,
  sexo: SEXOS_VALIDOS.has(cargado.sexo) ? cargado.sexo : FILTROS_INICIALES.sexo,
  fechaCargaDesde:
    typeof cargado.fechaCargaDesde === 'string'
      ? cargado.fechaCargaDesde
      : FILTROS_INICIALES.fechaCargaDesde,
  fechaCargaHasta:
    typeof cargado.fechaCargaHasta === 'string'
      ? cargado.fechaCargaHasta
      : FILTROS_INICIALES.fechaCargaHasta,
  ordenarPor: ORDENES_VALIDOS.has(cargado.ordenarPor)
    ? cargado.ordenarPor
    : FILTROS_INICIALES.ordenarPor,
  descendente:
    typeof cargado.descendente === 'boolean' ? cargado.descendente : FILTROS_INICIALES.descendente,
  page:
    typeof cargado.page === 'number' && Number.isInteger(cargado.page) && cargado.page >= 1
      ? cargado.page
      : 1,
})

/**
 * Estado del listado paginado de pacientes contra PacientesController (RF-26 / 26.1 / 26.2 / 26.3).
 * Si `pageSize` es `null` (esperando medición inicial del viewport), la consulta queda en pausa
 * para no disparar un pedido descartable.
 */
export function usePacientes(pageSize: number | null = PAGE_SIZE_FALLBACK) {
  const [filtros, actualizarFiltros, limpiarFiltros] = useFiltrosPersistidos(
    CLAVE_FILTROS,
    FILTROS_INICIALES,
    normalizarFiltros,
  )
  const {
    busqueda,
    estadoInternacion,
    motivoId,
    factorId,
    sexo,
    fechaCargaDesde,
    fechaCargaHasta,
    ordenarPor,
    descendente,
    page,
  } = filtros
  const [version, setVersion] = useState(0)

  const busquedaDebounced = useDebouncedValue(busqueda.trim(), 250)

  const motivosQuery = useApiQuery<MotivoInternacion[]>(listarMotivosInternacionRequest())
  const factoresQuery = useApiQuery<FactorDeRiesgo[]>(listarFactoresDeRiesgoRequest())

  const conInternacionActiva =
    estadoInternacion === 'todos' ? undefined : estadoInternacion === 'activos'

  const pageSizeEfectivo = pageSize ?? PAGE_SIZE_FALLBACK
  const rangoFechasInvalido = esRangoFechasInvalido(fechaCargaDesde, fechaCargaHasta)

  const pacientesQuery = useApiQuery<PaginatedList<PacienteResumen>>(
    listarPacientesRequest({
      page,
      pageSize: pageSizeEfectivo,
      busqueda: busquedaDebounced || undefined,
      sexo: sexo || undefined,
      factorDeRiesgoId: factorId,
      motivoInternacionId: motivoId,
      conInternacionActiva,
      fechaCargaDesde: fechaCargaDesde || undefined,
      fechaCargaHasta: fechaCargaHasta || undefined,
      ordenarPor,
      descendente,
    }),
    { deps: [version], enabled: pageSize !== null && !rangoFechasInvalido },
  )

  // Sin filtros y con una sola fila: sólo interesa `totalCount`, para distinguir
  // "no hay pacientes cargados" de "ningún paciente coincide con los filtros"
  const totalSinFiltrosQuery = useApiQuery<PaginatedList<PacienteResumen>>(
    listarPacientesRequest({ page: 1, pageSize: 1 }),
    { deps: [version] },
  )

  const totalPages = Math.max(1, pacientesQuery.data?.totalPages ?? 1)
  const ajustandoPagina = Boolean(pacientesQuery.data && page > totalPages)

  useEffect(() => {
    if (ajustandoPagina) {
      actualizarFiltros({ page: totalPages })
    }
  }, [ajustandoPagina, totalPages, actualizarFiltros])

  const actualizarBusqueda = (valor: string) => actualizarFiltros({ busqueda: valor, page: 1 })
  const actualizarEstadoInternacion = (valor: EstadoInternacionFiltro) =>
    actualizarFiltros({ estadoInternacion: valor, page: 1 })
  const actualizarMotivo = (valor: number | undefined) =>
    actualizarFiltros({ motivoId: valor, page: 1 })
  const actualizarFactor = (valor: number | undefined) =>
    actualizarFiltros({ factorId: valor, page: 1 })
  const actualizarSexo = (valor: Sexo | '') => actualizarFiltros({ sexo: valor, page: 1 })
  const actualizarFechaDesde = (valor: string) =>
    actualizarFiltros({ fechaCargaDesde: valor, page: 1 })
  const actualizarFechaHasta = (valor: string) =>
    actualizarFiltros({ fechaCargaHasta: valor, page: 1 })
  const actualizarOrden = (valor: PacienteOrden) =>
    actualizarFiltros({ ordenarPor: valor, descendente: valor === 'FechaCarga', page: 1 })
  const actualizarDescendente = (valor: boolean) =>
    actualizarFiltros({ descendente: valor, page: 1 })
  const setPage = (nuevaPagina: number) => actualizarFiltros({ page: Math.max(1, nuevaPagina) })

  const recargar = () => setVersion((v) => v + 1)

  const tieneFiltrosActivos = Boolean(
    busqueda.trim() ||
      estadoInternacion !== 'todos' ||
      motivoId !== undefined ||
      factorId !== undefined ||
      sexo ||
      fechaCargaDesde ||
      fechaCargaHasta ||
      ordenarPor !== 'Alfabetico' ||
      descendente,
  )

  return {
    busqueda,
    setBusqueda: actualizarBusqueda,
    estadoInternacion,
    setEstadoInternacion: actualizarEstadoInternacion,
    motivoId,
    setMotivoId: actualizarMotivo,
    factorId,
    setFactorId: actualizarFactor,
    sexo,
    setSexo: actualizarSexo,
    fechaCargaDesde,
    setFechaCargaDesde: actualizarFechaDesde,
    fechaCargaHasta,
    setFechaCargaHasta: actualizarFechaHasta,
    ordenarPor,
    setOrdenarPor: actualizarOrden,
    descendente,
    setDescendente: actualizarDescendente,
    page,
    setPage,
    limpiarFiltros,
    tieneFiltrosActivos,
    motivos: motivosQuery.data ?? [],
    factores: factoresQuery.data ?? [],
    catalogosError: motivosQuery.error ?? factoresQuery.error,
    pacientes: pacientesQuery.data?.items ?? [],
    totalCount: pacientesQuery.data?.totalCount ?? 0,
    /** Si hay al menos un paciente en el sistema, sin importar los filtros. Mientras no se sabe, se asume que sí hay si hay filtros. */
    hayPacientesCargados: totalSinFiltrosQuery.data
      ? totalSinFiltrosQuery.data.totalCount > 0
      : tieneFiltrosActivos,
    totalPages,
    cargandoInicial:
      !rangoFechasInvalido &&
      (pageSize === null || pacientesQuery.cargando || ajustandoPagina) &&
      (pacientesQuery.data === undefined || ajustandoPagina),
    actualizando: pacientesQuery.cargando && pacientesQuery.data !== undefined && !ajustandoPagina,
    error: rangoFechasInvalido ? null : pacientesQuery.error,
    recargar,
  }
}
