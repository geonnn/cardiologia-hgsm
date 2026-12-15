import { useState } from 'react'
import { useApiQuery } from '@/hooks/useApiQuery'
import { esRangoFechasInvalido } from '@/lib/fechas'
import {
  listarInternacionesPorPacienteRequest,
  type PaginatedListOfInternacionResumenDto,
} from '../api/internacionesApi'

const PAGE_SIZE = 10

/** Listado paginado, ordenamiento y filtrado temporal de internaciones de un paciente (RF-48 / 48.1 / 48.2). */
export function useInternacionesPaciente(pacienteId: string | undefined) {
  const [page, setPage] = useState(1)
  const [fechaDesde, setFechaDesde] = useState('')
  const [fechaHasta, setFechaHasta] = useState('')
  const [ascendente, setAscendente] = useState(false)
  const [version, setVersion] = useState(0)

  const rangoFechasInvalido = esRangoFechasInvalido(fechaDesde, fechaHasta)

  const query = useApiQuery<PaginatedListOfInternacionResumenDto>(
    listarInternacionesPorPacienteRequest(pacienteId ?? '', {
      page,
      pageSize: PAGE_SIZE,
      fechaDesde: fechaDesde || undefined,
      fechaHasta: fechaHasta || undefined,
      ascendente,
    }),
    {
      deps: [version],
      enabled: Boolean(pacienteId) && !rangoFechasInvalido,
    },
  )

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

  const recargar = () => setVersion((v) => v + 1)

  const tieneFiltrosActivos = Boolean(fechaDesde || fechaHasta || ascendente)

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
    internaciones: query.data?.items ?? [],
    totalCount: query.data?.totalCount ?? 0,
    totalPages: Math.max(1, query.data?.totalPages ?? 1),
    cargandoInicial: !rangoFechasInvalido && query.cargando && query.data === undefined,
    actualizando: query.cargando && query.data !== undefined,
    error: rangoFechasInvalido ? null : query.error,
    recargar,
  }
}
