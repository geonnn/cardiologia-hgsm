import { useState } from 'react'
import { useApiQuery } from '@/hooks/useApiQuery'
import { esRangoFechasInvalido } from '@/lib/fechas'
import {
  crearEstudio,
  eliminarEstudio,
  listarEstudiosRequest,
  type CrearEstudioPayload,
  type Estudio,
  type PaginatedList,
} from '../api/pacientesApi'

const PAGE_SIZE = 10

/** Listado paginado, filtrado por tipo y rango temporal, alta y baja de estudios de un paciente (RF-35–37). */
export function useEstudiosPaciente(pacienteId: string | undefined) {
  const [page, setPage] = useState(1)
  const [tipoEstudioId, setTipoEstudioId] = useState<number | null>(null)
  const [fechaDesde, setFechaDesde] = useState('')
  const [fechaHasta, setFechaHasta] = useState('')
  const [version, setVersion] = useState(0)

  const rangoFechasInvalido = esRangoFechasInvalido(fechaDesde, fechaHasta)

  const query = useApiQuery<PaginatedList<Estudio>>(
    listarEstudiosRequest(pacienteId ?? '', {
      page,
      pageSize: PAGE_SIZE,
      tipoEstudioId: tipoEstudioId ?? undefined,
      fechaDesde: fechaDesde || undefined,
      fechaHasta: fechaHasta || undefined,
    }),
    {
      deps: [version],
      enabled: Boolean(pacienteId) && !rangoFechasInvalido,
    },
  )

  const recargar = () => setVersion((v) => v + 1)

  const actualizarTipoEstudioId = (valor: number | null) => {
    setTipoEstudioId(valor)
    setPage(1)
  }

  const actualizarFechaDesde = (valor: string) => {
    setFechaDesde(valor)
    setPage(1)
  }

  const actualizarFechaHasta = (valor: string) => {
    setFechaHasta(valor)
    setPage(1)
  }

  const limpiarFiltros = () => {
    setTipoEstudioId(null)
    setFechaDesde('')
    setFechaHasta('')
    setPage(1)
  }

  const agregar = async (datos: CrearEstudioPayload) => {
    if (!pacienteId) return
    await crearEstudio(pacienteId, datos)
    setPage(1)
    recargar()
  }

  const eliminar = async (estudioId: string) => {
    if (!pacienteId) return
    await eliminarEstudio(pacienteId, estudioId)
    if ((query.data?.items.length ?? 0) <= 1 && page > 1) {
      setPage((p) => Math.max(1, p - 1))
    } else {
      recargar()
    }
  }

  const tieneFiltrosActivos = Boolean(tipoEstudioId !== null || fechaDesde || fechaHasta)

  return {
    page,
    setPage,
    tipoEstudioId,
    setTipoEstudioId: actualizarTipoEstudioId,
    fechaDesde,
    setFechaDesde: actualizarFechaDesde,
    fechaHasta,
    setFechaHasta: actualizarFechaHasta,
    limpiarFiltros,
    tieneFiltrosActivos,
    rangoFechasInvalido,
    estudios: query.data?.items ?? [],
    totalCount: query.data?.totalCount ?? 0,
    totalPages: Math.max(1, query.data?.totalPages ?? 1),
    cargandoInicial: !rangoFechasInvalido && query.cargando && query.data === undefined,
    actualizando: query.cargando && query.data !== undefined,
    error: rangoFechasInvalido ? null : query.error,
    recargar,
    agregar,
    eliminar,
  }
}
