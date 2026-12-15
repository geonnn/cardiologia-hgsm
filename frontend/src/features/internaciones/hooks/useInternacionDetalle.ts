import { useState } from 'react'
import { useApiQuery } from '@/hooks/useApiQuery'
import {
  listarEvolucionesRequest,
  listarPendientesRequest,
  listarTratamientosRequest,
  modificarInternacion,
  obtenerInternacionRequest,
  registrarAlta,
  type InternacionDetalle,
  type ModificarInternacionPayload,
  type PaginatedListOfEvolucionDto,
  type PaginatedListOfPendienteDto,
  type PaginatedListOfTratamientoDto,
  type RegistrarAltaPayload,
} from '../api/internacionesApi'

/** Estado de una internación individual: lectura, totales de pestañas, modificación/swap (RF-49) y alta (RF-50). */
export function useInternacionDetalle(id: string | undefined) {
  const [version, setVersion] = useState(0)
  const [evolucionesVersion, setEvolucionesVersion] = useState(0)
  const [tratamientosVersion, setTratamientosVersion] = useState(0)
  const [pendientesVersion, setPendientesVersion] = useState(0)

  const habilitado = Boolean(id)

  const query = useApiQuery<InternacionDetalle>(obtenerInternacionRequest(id ?? ''), {
    deps: [version],
    enabled: habilitado,
    resetOnKeyChange: true,
  })

  const evolucionesTotalQuery = useApiQuery<PaginatedListOfEvolucionDto>(
    listarEvolucionesRequest(id ?? '', { page: 1, pageSize: 1 }),
    { deps: [version, evolucionesVersion], enabled: habilitado, resetOnKeyChange: true },
  )

  const tratamientosTotalQuery = useApiQuery<PaginatedListOfTratamientoDto>(
    listarTratamientosRequest(id ?? '', { page: 1, pageSize: 1 }),
    { deps: [version, tratamientosVersion], enabled: habilitado, resetOnKeyChange: true },
  )

  const pendientesTotalQuery = useApiQuery<PaginatedListOfPendienteDto>(
    listarPendientesRequest(id ?? '', { page: 1, pageSize: 1 }),
    { deps: [version, pendientesVersion], enabled: habilitado, resetOnKeyChange: true },
  )

  const recargar = () => setVersion((v) => v + 1)
  const recargarTotalEvoluciones = () => setEvolucionesVersion((v) => v + 1)
  const recargarTotalTratamientos = () => setTratamientosVersion((v) => v + 1)
  const recargarTotalPendientes = () => setPendientesVersion((v) => v + 1)

  const modificar = async (payload: ModificarInternacionPayload) => {
    if (!id) return
    await modificarInternacion(id, payload)
    recargar()
  }

  const darAlta = async (payload: RegistrarAltaPayload) => {
    if (!id) return
    await registrarAlta(id, payload)
    recargar()
  }

  return {
    internacion: query.data ?? null,
    cargandoInicial: query.cargando && query.data === undefined,
    actualizando: query.cargando && query.data !== undefined,
    noEncontrado: query.errorStatus === 404,
    error: query.errorStatus === 404 ? null : query.error,
    totalEvoluciones: evolucionesTotalQuery.data?.totalCount,
    totalTratamientos: tratamientosTotalQuery.data?.totalCount,
    totalPendientes: pendientesTotalQuery.data?.totalCount,
    recargar,
    recargarTotalEvoluciones,
    recargarTotalTratamientos,
    recargarTotalPendientes,
    modificar,
    darAlta,
  }
}
