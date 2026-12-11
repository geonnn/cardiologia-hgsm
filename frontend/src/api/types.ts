/**
 * Alias de tipos generados desde OpenAPI (`./schema.d.ts`).
 * Usar este archivo para tipar requests y responses de `axios` sin duplicar DTOs del backend.
 */
import type { components } from './schema'

type Schemas = components['schemas']

// ---- Enums ----

export type Sexo = Schemas['Sexo']
export type Manejo = NonNullable<Schemas['Manejo']>
export type EstadoCamaTipo = NonNullable<Schemas['EstadoCamaTipo']>
export type CondicionAlta = NonNullable<Schemas['CondicionAlta']>
export type PacienteOrden = Schemas['PacienteOrden']

// ---- Pacientes y Estudios ----

export type PacienteResumenDto = Schemas['PacienteResumenDto']
export type PacienteDetalleDto = Schemas['PacienteDetalleDto']
export type ContactoDto = Schemas['ContactoDto']
export type EstudioDto = Schemas['EstudioDto']

export type CrearPacienteRequest = Schemas['CrearPacienteRequest']
export type ModificarPacienteRequest = Schemas['ModificarPacienteRequest']
export type AgregarContactoRequest = Schemas['AgregarContactoRequest']
export type ModificarContactoRequest = Schemas['ModificarContactoRequest']
export type ReemplazarFactoresDeRiesgoRequest = Schemas['ReemplazarFactoresDeRiesgoRequest']
export type CrearEstudioRequest = Schemas['CrearEstudioRequest']

export type PaginatedListOfPacienteResumenDto = Schemas['PaginatedListOfPacienteResumenDto']
export type PaginatedListOfEstudioDto = Schemas['PaginatedListOfEstudioDto']

// ---- Camas ----

export type BloqueoAislamientoCamaDto = Omit<
  Schemas['BloqueoAislamientoCamaDto'],
  'sectorCamaOrigen'
> & {
  sectorCamaOrigen: Manejo
}
export type OcupanteCamaDto = Omit<Schemas['OcupanteCamaDto'], 'manejo'> & {
  manejo: Manejo
}
export type CamaDto = Omit<Schemas['CamaDto'], 'sector' | 'ocupante' | 'bloqueadaPor'> & {
  sector: Manejo
  ocupante: OcupanteCamaDto | null
  bloqueadaPor: BloqueoAislamientoCamaDto | null
}
export type BloquearCamaRequest = Schemas['BloquearCamaRequest']
export type CrearCamaRequest = Schemas['CrearCamaRequest']

// ---- Catálogos ----

export type CatalogoNombreRequest = Schemas['CatalogoNombreRequest']
export type FactorDeRiesgoDto = Schemas['FactorDeRiesgoDto']
export type MedicoDeCabeceraDto = Schemas['MedicoDeCabeceraDto']
export type MotivoInternacionDto = Schemas['MotivoInternacionDto']
export type ObraSocialDto = Schemas['ObraSocialDto']
export type TipoEstudioDto = Schemas['TipoEstudioDto']

// ---- Pendientes ----

export type PendienteDto = Schemas['PendienteDto']
export type PendienteActivoDto = Omit<Schemas['PendienteActivoDto'], 'sector'> & {
  sector: Manejo
}
export type AgregarPendienteRequest = Schemas['AgregarPendienteRequest']
export type PaginatedListOfPendienteDto = Schemas['PaginatedListOfPendienteDto']
export type PaginatedListOfPendienteActivoDto = Omit<
  Schemas['PaginatedListOfPendienteActivoDto'],
  'items'
> & {
  items: PendienteActivoDto[]
}

// ---- Evoluciones ----

export type EvolucionDto = Schemas['EvolucionDto']
export type CrearEvolucionRequest = Schemas['CrearEvolucionRequest']
export type ModificarEvolucionRequest = Schemas['ModificarEvolucionRequest']
export type PaginatedListOfEvolucionDto = Schemas['PaginatedListOfEvolucionDto']

// ---- Tratamientos ----

export type TratamientoDto = Schemas['TratamientoDto']
export type CrearTratamientoRequest = Schemas['CrearTratamientoRequest']
export type ModificarTratamientoRequest = Schemas['ModificarTratamientoRequest']
export type PaginatedListOfTratamientoDto = Schemas['PaginatedListOfTratamientoDto']

// ---- Internaciones ----

export type InternacionCamaDto = Omit<Schemas['InternacionCamaDto'], 'sector'> & { sector: Manejo }
export type InternacionPacienteDto = Schemas['InternacionPacienteDto']
export type InternacionResumenDto = Omit<
  Schemas['InternacionResumenDto'],
  'manejo' | 'condicionAlta' | 'cama'
> & {
  manejo: Manejo
  condicionAlta: CondicionAlta | null
  cama: InternacionCamaDto
}
export type InternacionDetalleDto = Omit<
  Schemas['InternacionDetalleDto'],
  'manejo' | 'condicionAlta' | 'cama' | 'camaAislamiento'
> & {
  manejo: Manejo
  condicionAlta: CondicionAlta | null
  cama: InternacionCamaDto
  camaAislamiento: InternacionCamaDto | null
}
export type InternacionAltaResumenDto = Omit<
  Schemas['InternacionAltaResumenDto'],
  'sector' | 'manejo' | 'condicionAlta'
> & {
  sector: Manejo
  manejo: Manejo
  condicionAlta: CondicionAlta
}
export type PaginatedListOfInternacionAltaResumenDto = Omit<
  Schemas['PaginatedListOfInternacionAltaResumenDto'],
  'items'
> & {
  items: InternacionAltaResumenDto[]
}
export type PaginatedListOfInternacionResumenDto = Omit<
  Schemas['PaginatedListOfInternacionResumenDto'],
  'items'
> & {
  items: InternacionResumenDto[]
}
export type CrearInternacionRequest = Schemas['CrearInternacionRequest']
export type ModificarInternacionRequest = Schemas['ModificarInternacionRequest']
export type RegistrarAltaRequest = Schemas['RegistrarAltaRequest']
