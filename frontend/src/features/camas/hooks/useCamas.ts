import { useState } from 'react'
import { useApiQuery } from '@/hooks/useApiQuery'
import { useFiltrosPersistidos } from '@/hooks/useFiltrosPersistidos'
import {
  aCamas,
  bloquearCama as bloquearCamaApi,
  cambiarEstadoCama,
  crearCama as crearCamaApi,
  eliminarCama as eliminarCamaApi,
  listarCamasRequest,
  type AccionEstadoApi,
  type BloquearCamaRequest,
  type CamaDto,
} from '../api/camasApi'
import { ESTADOS, SECTORES } from '../constants'
import type { Cama, FiltroEstado, NuevaCama, Sector } from '../types'
import { contarPorEstado, ordenarCamas } from '../utils'

const CLAVE_FILTROS = 'camas'

interface FiltrosCamas {
  sector: Sector
  filtro: FiltroEstado
}

const FILTROS_INICIALES: FiltrosCamas = {
  sector: SECTORES[0],
  filtro: 'todos',
}

const SECTORES_VALIDOS = new Set<Sector>(SECTORES)
const FILTROS_VALIDOS = new Set<FiltroEstado>(['todos', ...ESTADOS])

const normalizarFiltros = (cargado: FiltrosCamas): FiltrosCamas => ({
  sector: SECTORES_VALIDOS.has(cargado.sector) ? cargado.sector : FILTROS_INICIALES.sector,
  filtro: FILTROS_VALIDOS.has(cargado.filtro) ? cargado.filtro : FILTROS_INICIALES.filtro,
})

/**
 * Estado de la vista de camas contra la WebApi (CamasController):
 * - `visibles`: GET api/camas?sector=&estado= con los filtros seleccionados (RF-11.1).
 * - `todas`: GET api/camas sin filtros, para los contadores de cada filtro y sector
 *   y para validar que el número de cama no se repita.
 * Después de crear o cambiar el estado de una cama se vuelven a pedir ambas listas.
 */
export function useCamas() {
  const [{ sector, filtro }, actualizarFiltros] = useFiltrosPersistidos(
    CLAVE_FILTROS,
    FILTROS_INICIALES,
    normalizarFiltros,
  )
  // Incrementar fuerza una nueva consulta de ambas listas
  const [version, setVersion] = useState(0)

  const estado = filtro === 'todos' ? undefined : filtro

  const todasQuery = useApiQuery<CamaDto[], Cama[]>(listarCamasRequest(), { select: aCamas, deps: [version] })
  const visiblesQuery = useApiQuery<CamaDto[], Cama[]>(listarCamasRequest({ sector, estado }), {
    select: aCamas,
    deps: [version],
  })

  const todas = todasQuery.data ?? []
  const camasDelSector = todas.filter((c) => c.sector === sector)
  const conteos = contarPorEstado(camasDelSector)
  const visibles = [...(visiblesQuery.data ?? [])].sort(ordenarCamas)
  const totalPorSector = (s: Sector) => todas.filter((c) => c.sector === s).length

  const recargar = () => setVersion((v) => v + 1)

  const cambiarSector = (nuevo: Sector) => {
    actualizarFiltros({ sector: nuevo, filtro: 'todos' })
  }

  const setFiltro = (nuevo: FiltroEstado) => {
    actualizarFiltros({ filtro: nuevo })
  }

  /** RF-10. Si la API devuelve error, se propaga para que el formulario lo muestre. */
  const crearCama = async (nueva: NuevaCama) => {
    const id = await crearCamaApi(nueva)
    // Mostrar el sector de la cama nueva, sin filtros, para que quede visible
    cambiarSector(nueva.sector)
    recargar()
    return id
  }

  /** RF-27. Si la API devuelve error (ej. 409), se propaga para que el diálogo lo muestre. */
  const bloquearCama = async (cama: Cama, payload: BloquearCamaRequest) => {
    await bloquearCamaApi(cama.id, payload)
    recargar()
  }

  /** RF-28 a RF-30. Si la API devuelve error (ej. 409), se propaga. */
  const cambiarEstado = async (cama: Cama, accion: AccionEstadoApi) => {
    await cambiarEstadoCama(cama.id, accion)
    recargar()
  }

  /** Baja lógica de cama (solo Disponible o Deshabilitada). Si la API devuelve error, se propaga. */
  const eliminarCama = async (cama: Cama) => {
    await eliminarCamaApi(cama.id)
    recargar()
  }

  return {
    sector,
    filtro,
    todas,
    visibles,
    conteos,
    totalPorSector,
    /** true sólo en la primera carga (todavía no hay datos completos para mostrar). */
    cargandoInicial:
      (visiblesQuery.cargando && visiblesQuery.data === undefined) ||
      (todasQuery.cargando && todasQuery.data === undefined),
    /** true mientras se vuelve a consultar con datos ya en pantalla. */
    actualizando: visiblesQuery.cargando && visiblesQuery.data !== undefined,
    error: visiblesQuery.error ?? todasQuery.error,
    recargar,
    cambiarSector,
    setFiltro,
    crearCama,
    bloquearCama,
    cambiarEstado,
    eliminarCama,
  }
}
