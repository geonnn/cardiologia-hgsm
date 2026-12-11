import type { Manejo, Sexo } from '@/api/types'
import type { AccionEstadoApi } from './api/camasApi'

/** Alias de UI para el enum `Manejo` del backend (fuente de verdad: `@/api/types`). */
export type Sector = Manejo

/** Espeja los estados de `Cama.EstadoCama` del dominio (backend). */
export type EstadoCama = 'ocupada' | 'disponible' | 'aislamiento' | 'deshabilitada'

/** Re-exportado desde `@/api/types`. */
export type { Sexo }

/** Paciente que ocupa la cama (OcupanteCamaDto del backend). */
export interface PacienteInternado {
  internacionId: string
  pacienteId: string
  nombreCompleto: string
  dni: string
  edad: number
  sexo: Sexo
  manejo: Sector
  motivosInternacion: string[]
  /** Días desde la fecha de internación (0 = ingresó hoy). */
  diasInternado: number
  /** Fecha y hora ISO de ingreso de la internación activa. */
  fechaInternacion: string
  /** Motivo o tipo de aislamiento registrado en la internación, si existe. */
  aislamiento?: string
  /** Id de la cama bloqueada por aislamiento desde esta internación, si existe. */
  camaAislamientoId?: string
}

/** Internación activa que mantiene bloqueada la cama por aislamiento (BloqueoAislamientoCamaDto). */
export interface BloqueoAislamiento {
  internacionId: string
  pacienteId: string
  nombreCompleto: string
  numeroCamaOrigen: number
  sectorCamaOrigen: Sector
  aislamiento?: string
}

export interface Cama {
  id: string
  numero: number
  sector: Sector
  estado: EstadoCama
  paciente?: PacienteInternado
  bloqueadaPor?: BloqueoAislamiento
}

export type FiltroEstado = EstadoCama | 'todos'

/** Datos para crear una cama (RF-10). La cama se crea siempre en estado "disponible". */
export interface NuevaCama {
  numero: number
  sector: Sector
}

/** Acción disponible en el menú de una cama. Si tiene `accionApi`, cambia el estado de la cama en el backend. */
export interface AccionCama {
  id: string
  label: string
  accionApi?: AccionEstadoApi
  /** Participio para el mensaje de confirmación: "Cama 3 de UCO <mensaje>". */
  mensaje?: string
  tone?: 'default' | 'danger'
}
