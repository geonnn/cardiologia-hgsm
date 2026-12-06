export {
  listarInternacionesPorPacienteRequest,
  listarPendientesActivosRequest,
  obtenerInternacionActivaRequest,
  registrarAlta,
  type InternacionDetalle,
  type InternacionResumen,
  type PaginatedListOfInternacionResumenDto,
  type PaginatedListOfPendienteActivoDto,
  type PendienteActivo,
  type RegistrarAltaPayload,
} from './api/internacionesApi'
export { HistorialInternacionesPanel } from './components/HistorialInternacionesPanel'
export { PanelInternacionActiva } from './components/PanelInternacionActiva'
export { RegistrarAltaDialog } from './components/RegistrarAltaDialog'
export { DetalleInternacionPage } from './pages/DetalleInternacionPage'
export { NuevaInternacionPage } from './pages/NuevaInternacionPage'
