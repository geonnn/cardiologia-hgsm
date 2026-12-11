// Acceso a InternacionesController, EvolucionesController, TratamientosController, PendientesController y consultas por paciente.
import type { AxiosRequestConfig } from 'axios'
import type {
  AgregarPendienteRequest,
  CamaDto,
  CondicionAlta,
  CrearEvolucionRequest,
  CrearInternacionRequest,
  CrearTratamientoRequest,
  EstadoCamaTipo,
  EvolucionDto,
  InternacionAltaResumenDto,
  InternacionCamaDto,
  InternacionDetalleDto,
  InternacionPacienteDto,
  InternacionResumenDto,
  Manejo,
  ModificarEvolucionRequest,
  ModificarInternacionRequest,
  ModificarTratamientoRequest,
  MotivoInternacionDto,
  ObraSocialDto,
  PacienteDetalleDto,
  PacienteResumenDto,
  PaginatedListOfEvolucionDto,
  PaginatedListOfInternacionAltaResumenDto,
  PaginatedListOfInternacionResumenDto,
  PaginatedListOfPacienteResumenDto,
  PaginatedListOfPendienteActivoDto,
  PaginatedListOfPendienteDto,
  PaginatedListOfTratamientoDto,
  PendienteActivoDto,
  PendienteDto,
  RegistrarAltaRequest,
  TratamientoDto,
} from '@/api/types'
import { api } from '@/lib/api'

export type {
  AgregarPendienteRequest,
  CamaDto,
  CondicionAlta,
  CrearEvolucionRequest,
  CrearTratamientoRequest,
  EstadoCamaTipo,
  EvolucionDto,
  InternacionAltaResumenDto,
  InternacionCamaDto,
  InternacionDetalleDto,
  InternacionPacienteDto,
  InternacionResumenDto,
  Manejo,
  ModificarEvolucionRequest,
  ModificarTratamientoRequest,
  MotivoInternacionDto,
  ObraSocialDto,
  PacienteDetalleDto,
  PacienteResumenDto,
  PaginatedListOfEvolucionDto,
  PaginatedListOfInternacionAltaResumenDto,
  PaginatedListOfInternacionResumenDto,
  PaginatedListOfPacienteResumenDto,
  PaginatedListOfPendienteActivoDto,
  PaginatedListOfPendienteDto,
  PaginatedListOfTratamientoDto,
  PendienteActivoDto,
  PendienteDto,
  TratamientoDto,
}

export type InternacionAltaResumen = InternacionAltaResumenDto
export type InternacionResumen = InternacionResumenDto
export type InternacionDetalle = InternacionDetalleDto
export type Evolucion = EvolucionDto
export type Tratamiento = TratamientoDto
export type Pendiente = PendienteDto
export type PendienteActivo = PendienteActivoDto

export interface FiltrosInternacionesPaciente {
  page?: number
  pageSize?: number
  fechaDesde?: string
  fechaHasta?: string
  ascendente?: boolean
}

export interface FiltrosEvolucionesInternacion {
  page?: number
  pageSize?: number
  fechaDesde?: string
  fechaHasta?: string
  ascendente?: boolean
}

export interface FiltrosTratamientosInternacion {
  page?: number
  pageSize?: number
  fechaDesde?: string
  fechaHasta?: string
  ascendente?: boolean
}

export interface FiltrosPendientesInternacion {
  page?: number
  pageSize?: number
  realizado?: boolean
  fechaDesde?: string
  fechaHasta?: string
  ascendente?: boolean
}

export interface FiltrosPendientesActivos extends FiltrosPendientesInternacion {
  sector?: Manejo
}

export interface FiltrosAltasInternaciones {
  page?: number
  pageSize?: number
  sector?: Manejo
  condicionAlta?: CondicionAlta
  fechaDesde?: string
  fechaHasta?: string
  ascendente?: boolean
}

export interface CrearInternacionPayload {
  pacienteId: string
  camaId: string
  enfermedadActual: string
  motivoInternacionIds: number[]
  manejo?: Manejo | null
  fechaInternacion?: string | null
  obraSocialId?: number | null
  aislamiento?: string | null
  camaAislamientoId?: string | null
  parametrosAntropometria?: string | null
  tratamientoPrevio?: string | null
  tratamientoActual?: string | null
  observaciones?: string | null
}

export interface ModificarInternacionPayload {
  camaId: string
  fechaInternacion: string
  manejo: Manejo
  enfermedadActual: string
  motivoInternacionIds: number[]
  obraSocialId?: number | null
  aislamiento?: string | null
  camaAislamientoId?: string | null
  parametrosAntropometria?: string | null
  tratamientoPrevio?: string | null
  observaciones?: string | null
}

export interface RegistrarAltaPayload {
  condicionAlta: CondicionAlta
  fechaFin: string
}

const BASE_PATH = '/internaciones'

// ---- Builders para useApiQuery ----

/** GET api/internaciones/{id} */
export const obtenerInternacionRequest = (id: string): AxiosRequestConfig => ({
  method: 'get',
  url: `${BASE_PATH}/${id}`,
})

/** GET api/pacientes/{pacienteId}/internacion-activa */
export const obtenerInternacionActivaRequest = (pacienteId: string): AxiosRequestConfig => ({
  method: 'get',
  url: `/pacientes/${pacienteId}/internacion-activa`,
})

/** HU-21 / RF-48, 48.1, 48.2 — GET api/pacientes/{pacienteId}/internaciones */
export const listarInternacionesPorPacienteRequest = (
  pacienteId: string,
  params: FiltrosInternacionesPaciente = {},
): AxiosRequestConfig => ({
  method: 'get',
  url: `/pacientes/${pacienteId}/internaciones`,
  params: {
    page: params.page,
    pageSize: params.pageSize,
    fechaDesde: params.fechaDesde || undefined,
    fechaHasta: params.fechaHasta || undefined,
    ascendente: params.ascendente,
  },
})

/** HU-24 / RF-39, 39.1, 39.2 — GET api/internaciones/{internacionId}/evoluciones */
export const listarEvolucionesRequest = (
  internacionId: string,
  params: FiltrosEvolucionesInternacion = {},
): AxiosRequestConfig => ({
  method: 'get',
  url: `${BASE_PATH}/${internacionId}/evoluciones`,
  params: {
    page: params.page,
    pageSize: params.pageSize,
    fechaDesde: params.fechaDesde || undefined,
    fechaHasta: params.fechaHasta || undefined,
    ascendente: params.ascendente,
  },
})

/** HU-26 / RF-41, 41.1, 41.2 — GET api/internaciones/{internacionId}/tratamientos */
export const listarTratamientosRequest = (
  internacionId: string,
  params: FiltrosTratamientosInternacion = {},
): AxiosRequestConfig => ({
  method: 'get',
  url: `${BASE_PATH}/${internacionId}/tratamientos`,
  params: {
    page: params.page,
    pageSize: params.pageSize,
    fechaDesde: params.fechaDesde || undefined,
    fechaHasta: params.fechaHasta || undefined,
    ascendente: params.ascendente,
  },
})

/** HU-33 / RF-45, 45.1, 45.2 — GET api/internaciones/{internacionId}/pendientes */
export const listarPendientesRequest = (
  internacionId: string,
  params: FiltrosPendientesInternacion = {},
): AxiosRequestConfig => ({
  method: 'get',
  url: `${BASE_PATH}/${internacionId}/pendientes`,
  params: {
    page: params.page,
    pageSize: params.pageSize,
    realizado: params.realizado,
    fechaDesde: params.fechaDesde || undefined,
    fechaHasta: params.fechaHasta || undefined,
    ascendente: params.ascendente,
  },
})

/** Listado global de internaciones finalizadas — GET api/internaciones/altas */
export const listarAltasInternacionesRequest = (
  params: FiltrosAltasInternaciones = {},
): AxiosRequestConfig => ({
  method: 'get',
  url: `${BASE_PATH}/altas`,
  params: {
    page: params.page,
    pageSize: params.pageSize,
    sector: params.sector,
    condicionAlta: params.condicionAlta,
    fechaDesde: params.fechaDesde || undefined,
    fechaHasta: params.fechaHasta || undefined,
    ascendente: params.ascendente,
  },
})

/** Listado global de pendientes de internaciones activas — GET api/pendientes */
export const listarPendientesActivosRequest = (
  params: FiltrosPendientesActivos = {},
): AxiosRequestConfig => ({
  method: 'get',
  url: '/pendientes',
  params: {
    page: params.page,
    pageSize: params.pageSize,
    sector: params.sector,
    realizado: params.realizado,
    fechaDesde: params.fechaDesde || undefined,
    fechaHasta: params.fechaHasta || undefined,
    ascendente: params.ascendente,
  },
})

// ---- Builders auxiliares de catálogos y selectores ----

export const listarCamasInternacionRequest = (estado?: EstadoCamaTipo): AxiosRequestConfig => ({
  method: 'get',
  url: '/camas',
  params: { estado },
})

export const listarMotivosInternacionRequest = (): AxiosRequestConfig => ({
  method: 'get',
  url: '/motivos-internacion',
})

export const listarObrasSocialesRequest = (): AxiosRequestConfig => ({
  method: 'get',
  url: '/obras-sociales',
})

export const buscarPacientesRequest = (busqueda: string): AxiosRequestConfig => {
  const termino = busqueda.trim()
  return {
    method: 'get',
    url: '/pacientes',
    params: termino
      ? {
          busqueda: termino,
          page: 1,
          pageSize: 8,
        }
      : {
          conInternacionActiva: false,
          ordenarPor: 'FechaCarga',
          descendente: true,
          page: 1,
          pageSize: 6,
        },
  }
}

export const obtenerPacientePorIdRequest = (id: string): AxiosRequestConfig => ({
  method: 'get',
  url: `/pacientes/${id}`,
})

// ---- Mutaciones ----

/** HU-19 / RF-47 — POST api/internaciones */
export async function crearInternacion(payload: CrearInternacionPayload): Promise<string> {
  const body: CrearInternacionRequest = {
    pacienteId: payload.pacienteId,
    camaId: payload.camaId,
    enfermedadActual: payload.enfermedadActual,
    motivoInternacionIds: payload.motivoInternacionIds,
    manejo: payload.manejo ?? null,
    fechaInternacion: payload.fechaInternacion || null,
    obraSocialId: payload.obraSocialId ?? null,
    aislamiento: payload.aislamiento || null,
    camaAislamientoId: payload.camaAislamientoId || null,
    parametrosAntropometria: payload.parametrosAntropometria || null,
    tratamientoPrevio: payload.tratamientoPrevio || null,
    tratamientoActual: payload.tratamientoActual || null,
    observaciones: payload.observaciones || null,
  }

  const { data } = await api.post<{ id: string }>(BASE_PATH, body)
  return data.id
}

/** HU-20 / RF-49 — PUT api/internaciones/{id} */
export async function modificarInternacion(
  id: string,
  payload: ModificarInternacionPayload,
): Promise<void> {
  const body: ModificarInternacionRequest = {
    camaId: payload.camaId,
    fechaInternacion: payload.fechaInternacion,
    manejo: payload.manejo,
    enfermedadActual: payload.enfermedadActual,
    motivoInternacionIds: payload.motivoInternacionIds,
    obraSocialId: payload.obraSocialId ?? null,
    aislamiento: payload.aislamiento || null,
    camaAislamientoId: payload.camaAislamientoId || null,
    parametrosAntropometria: payload.parametrosAntropometria || null,
    tratamientoPrevio: payload.tratamientoPrevio || null,
    observaciones: payload.observaciones || null,
  }

  await api.put(`${BASE_PATH}/${id}`, body)
}

/** HU-22 / RF-50 — POST api/internaciones/{id}/alta */
export async function registrarAlta(id: string, payload: RegistrarAltaPayload): Promise<void> {
  const body: RegistrarAltaRequest = {
    condicionAlta: payload.condicionAlta,
    fechaFin: payload.fechaFin,
  }

  await api.post(`${BASE_PATH}/${id}/alta`, body)
}

/** HU-23 / RF-38 — POST api/internaciones/{internacionId}/evoluciones */
export async function crearEvolucion(
  internacionId: string,
  payload: CrearEvolucionRequest,
): Promise<string> {
  const body: CrearEvolucionRequest = {
    detalle: payload.detalle.trim(),
    fecha: payload.fecha,
  }

  const { data } = await api.post<{ id: string }>(
    `${BASE_PATH}/${internacionId}/evoluciones`,
    body,
  )
  return data.id
}

/** PUT api/internaciones/{internacionId}/evoluciones/{evolucionId} */
export async function modificarEvolucion(
  internacionId: string,
  evolucionId: string,
  payload: ModificarEvolucionRequest,
): Promise<void> {
  const body: ModificarEvolucionRequest = {
    detalle: payload.detalle.trim(),
    fecha: payload.fecha ?? null,
  }

  await api.put(`${BASE_PATH}/${internacionId}/evoluciones/${evolucionId}`, body)
}

/** DELETE api/internaciones/{internacionId}/evoluciones/{evolucionId} */
export async function eliminarEvolucion(
  internacionId: string,
  evolucionId: string,
): Promise<void> {
  await api.delete(`${BASE_PATH}/${internacionId}/evoluciones/${evolucionId}`)
}

/** HU-25 / RF-40 — POST api/internaciones/{internacionId}/tratamientos */
export async function crearTratamiento(
  internacionId: string,
  payload: CrearTratamientoRequest,
): Promise<string> {
  const body: CrearTratamientoRequest = {
    descripcion: payload.descripcion.trim(),
    fecha: payload.fecha ?? null,
  }

  const { data } = await api.post<{ id: string }>(
    `${BASE_PATH}/${internacionId}/tratamientos`,
    body,
  )
  return data.id
}

/** HU-27 / RF-42 — PUT api/internaciones/{internacionId}/tratamientos/{tratamientoId} */
export async function modificarTratamiento(
  internacionId: string,
  tratamientoId: string,
  payload: ModificarTratamientoRequest,
): Promise<void> {
  const body: ModificarTratamientoRequest = {
    descripcion: payload.descripcion.trim(),
    fecha: payload.fecha ?? null,
  }

  await api.put(`${BASE_PATH}/${internacionId}/tratamientos/${tratamientoId}`, body)
}

/** HU-28 / RF-43 — DELETE api/internaciones/{internacionId}/tratamientos/{tratamientoId} */
export async function eliminarTratamiento(
  internacionId: string,
  tratamientoId: string,
): Promise<void> {
  await api.delete(`${BASE_PATH}/${internacionId}/tratamientos/${tratamientoId}`)
}

/** HU-32 / RF-44 — POST api/internaciones/{internacionId}/pendientes */
export async function agregarPendiente(
  internacionId: string,
  payload: AgregarPendienteRequest,
): Promise<string> {
  const body: AgregarPendienteRequest = {
    titulo: payload.titulo.trim(),
    descripcion: payload.descripcion.trim(),
  }

  const { data } = await api.post<{ id: string }>(
    `${BASE_PATH}/${internacionId}/pendientes`,
    body,
  )
  return data.id
}

/** HU-34 / RF-46 — POST api/internaciones/{internacionId}/pendientes/{pendienteId}/realizar */
export async function registrarRealizacionPendiente(
  internacionId: string,
  pendienteId: string,
): Promise<void> {
  await api.post(`${BASE_PATH}/${internacionId}/pendientes/${pendienteId}/realizar`)
}

/** Reversión de RF-46 — POST api/internaciones/{internacionId}/pendientes/{pendienteId}/desmarcar */
export async function desmarcarRealizacionPendiente(
  internacionId: string,
  pendienteId: string,
): Promise<void> {
  await api.post(`${BASE_PATH}/${internacionId}/pendientes/${pendienteId}/desmarcar`)
}
