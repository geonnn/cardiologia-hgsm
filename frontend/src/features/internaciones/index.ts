export {
  listarAltasInternacionesRequest,
  listarInternacionesPorPacienteRequest,
  listarPendientesActivosRequest,
  obtenerInternacionActivaRequest,
  registrarAlta,
  type InternacionAltaResumen,
  type InternacionDetalle,
  type InternacionResumen,
  type PaginatedListOfInternacionAltaResumenDto,
  type PaginatedListOfInternacionResumenDto,
  type PaginatedListOfPendienteActivoDto,
  type PendienteActivo,
  type RegistrarAltaPayload,
} from './api/internacionesApi'
export { CONDICION_ALTA_POR_VALOR, MAX_LONGITUD_AISLAMIENTO } from './constants'
export { HistorialInternacionesPanel } from './components/HistorialInternacionesPanel'
export { PanelInternacionActiva } from './components/PanelInternacionActiva'
export { RegistrarAltaDialog } from './components/RegistrarAltaDialog'
export { DetalleInternacionPage } from './pages/DetalleInternacionPage'
export { NuevaInternacionPage } from './pages/NuevaInternacionPage'
