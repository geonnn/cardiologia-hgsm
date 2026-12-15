import { useState } from 'react'
import { useApiQuery } from '@/hooks/useApiQuery'
import { esRangoFechasInvalido } from '@/lib/fechas'
import {
  crearEvolucion,
  eliminarEvolucion,
  listarEvolucionesRequest,
  modificarEvolucion,
  type CrearEvolucionRequest,
  type ModificarEvolucionRequest,
  type PaginatedListOfEvolucionDto,
} from '../api/internacionesApi'

const PAGE_SIZE = 10

/** Listado paginado, ordenamiento, filtrado, alta, edición de la última nota y baja de evoluciones (HU-23, HU-24). */
export function useEvolucionesInternacion(
  internacionId: string | undefined,
  estaActiva: boolean,
) {
  const [page, setPage] = useState(1)
  const [fechaDesde, setFechaDesde] = useState('')
  const [fechaHasta, setFechaHasta] = useState('')
  const [ascendente, setAscendente] = useState(false)
  const [version, setVersion] = useState(0)

  const tieneFiltrosActivos = Boolean(fechaDesde || fechaHasta || ascendente)
  const rangoFechasInvalido = esRangoFechasInvalido(fechaDesde, fechaHasta)

  const query = useApiQuery<PaginatedListOfEvolucionDto>(
    listarEvolucionesRequest(internacionId ?? '', {
      page,
      pageSize: PAGE_SIZE,
      fechaDesde: fechaDesde || undefined,
      fechaHasta: fechaHasta || undefined,
      ascendente,
    }),
    {
      deps: [version],
      enabled: Boolean(internacionId) && !rangoFechasInvalido,
    },
  )

  // Cuando la vista actual está filtrada o paginada, obtenemos la última evolución
  // para que "Copiar última evolución" esté siempre disponible al crear una nueva nota.
  const necesitaConsultaUltima = Boolean(internacionId) && estaActiva && (tieneFiltrosActivos || page > 1)
  const queryUltima = useApiQuery<PaginatedListOfEvolucionDto>(
    listarEvolucionesRequest(internacionId ?? '', {
      page: 1,
      pageSize: 1,
      ascendente: false,
    }),
    {
      deps: [version],
      enabled: necesitaConsultaUltima,
    },
  )

  const recargar = () => setVersion((v) => v + 1)

  const actualizarFechaDesde = (valor: string) => {
    setFechaDesde(valor)
    setPage(1)
  }

  const actualizarFechaHasta = (valor: string) => {
    setFechaHasta(valor)
    setPage(1)
  }

  const actualizarAscendente = (valor: boolean) => {
    setAscendente(valor)
    setPage(1)
  }

  const limpiarFiltros = () => {
    setFechaDesde('')
    setFechaHasta('')
    setAscendente(false)
    setPage(1)
  }

  const crear = async (payload: CrearEvolucionRequest) => {
    if (!internacionId) return
    await crearEvolucion(internacionId, payload)
    setPage(1)
    recargar()
  }

  const modificar = async (evolucionId: string, payload: ModificarEvolucionRequest) => {
    if (!internacionId) return
    await modificarEvolucion(internacionId, evolucionId, payload)
    recargar()
  }

  const eliminar = async (evolucionId: string) => {
    if (!internacionId) return
    await eliminarEvolucion(internacionId, evolucionId)
    if ((query.data?.items.length ?? 0) <= 1 && page > 1) {
      setPage((p) => Math.max(1, p - 1))
    }
    recargar()
  }

  const evoluciones = query.data?.items ?? []
  const ultimaEvolucion =
    evoluciones.find((e) => e.esUltima) ??
    (necesitaConsultaUltima ? (queryUltima.data?.items[0] ?? null) : null)

  return {
    page,
    setPage,
    fechaDesde,
    setFechaDesde: actualizarFechaDesde,
    fechaHasta,
    setFechaHasta: actualizarFechaHasta,
    ascendente,
    setAscendente: actualizarAscendente,
    limpiarFiltros,
    tieneFiltrosActivos,
    rangoFechasInvalido,
    evoluciones,
    ultimaEvolucion,
    totalCount: query.data?.totalCount ?? 0,
    totalPages: Math.max(1, query.data?.totalPages ?? 1),
    cargandoInicial: !rangoFechasInvalido && query.cargando && query.data === undefined,
    actualizando: query.cargando && query.data !== undefined,
    error: rangoFechasInvalido ? null : query.error,
    recargar,
    crear,
    modificar,
    eliminar,
  }
}
