import { useState } from 'react'
import {
  listarInternacionesPorPacienteRequest,
  obtenerInternacionActivaRequest,
  type InternacionDetalle,
  type PaginatedListOfInternacionResumenDto,
} from '@/features/internaciones'
import { useApiQuery } from '@/hooks/useApiQuery'
import { eliminarMedicoDeCabecera, obtenerOCrearMedicoConEstado } from '../api/catalogosApi'
import {
  agregarContacto,
  eliminarContacto,
  listarEstudiosRequest,
  modificarContacto,
  modificarPaciente,
  obtenerPacienteRequest,
  reemplazarFactoresDeRiesgo,
  type ContactoInput,
  type Estudio,
  type ModificarPacientePayload,
  type PacienteDetalle,
  type PaginatedList,
} from '../api/pacientesApi'

/**
 * Estado de la ficha clínica de un paciente y contadores de pestañas.
 */
export function usePacienteDetalle(id: string | undefined) {
  const [pacienteVersion, setPacienteVersion] = useState(0)
  const [estudiosTotalVersion, setEstudiosTotalVersion] = useState(0)

  const habilitado = Boolean(id)

  const pacienteQuery = useApiQuery<PacienteDetalle>(obtenerPacienteRequest(id ?? ''), {
    deps: [pacienteVersion],
    enabled: habilitado,
    resetOnKeyChange: true,
  })

  const estudiosResumenQuery = useApiQuery<PaginatedList<Estudio>>(
    listarEstudiosRequest(id ?? '', { page: 1, pageSize: 1 }),
    {
      deps: [pacienteVersion, estudiosTotalVersion],
      enabled: habilitado,
      resetOnKeyChange: true,
    },
  )

  const internacionActivaQuery = useApiQuery<InternacionDetalle>(
    obtenerInternacionActivaRequest(id ?? ''),
    {
      deps: [pacienteVersion],
      enabled: habilitado,
      resetOnKeyChange: true,
    },
  )

  const internacionesResumenQuery = useApiQuery<PaginatedListOfInternacionResumenDto>(
    listarInternacionesPorPacienteRequest(id ?? '', { page: 1, pageSize: 1 }),
    {
      deps: [pacienteVersion],
      enabled: habilitado,
      resetOnKeyChange: true,
    },
  )

  const recargarPaciente = () => setPacienteVersion((v) => v + 1)
  const recargarTotalEstudios = () => setEstudiosTotalVersion((v) => v + 1)

  const guardarDatos = async (
    datos: Omit<ModificarPacientePayload, 'medicoDeCabeceraId'> & {
      medicoDeCabeceraNombre: string
      factorDeRiesgoIds: number[]
    },
  ) => {
    if (!id) return
    const medicoRes = datos.medicoDeCabeceraNombre.trim()
      ? await obtenerOCrearMedicoConEstado(datos.medicoDeCabeceraNombre.trim())
      : null

    try {
      await modificarPaciente(id, {
        nombre: datos.nombre,
        apellido: datos.apellido,
        dni: datos.dni,
        fechaNacimiento: datos.fechaNacimiento,
        sexo: datos.sexo,
        antecedentes: datos.antecedentes,
        medicoDeCabeceraId: medicoRes?.id ?? null,
      })
    } catch (err) {
      if (medicoRes?.creado) void eliminarMedicoDeCabecera(medicoRes.id)
      throw err
    }

    try {
      await reemplazarFactoresDeRiesgo(id, datos.factorDeRiesgoIds)
    } finally {
      recargarPaciente()
    }
  }

  const guardarContacto = async (contactoId: string | null, datos: ContactoInput) => {
    if (!id) return
    if (contactoId) {
      await modificarContacto(id, contactoId, datos)
    } else {
      await agregarContacto(id, datos)
    }
    recargarPaciente()
  }

  const borrarContacto = async (contactoId: string) => {
    if (!id) return
    await eliminarContacto(id, contactoId)
    recargarPaciente()
  }

  return {
    paciente: pacienteQuery.data ?? null,
    cargandoInicial: pacienteQuery.cargando && pacienteQuery.data === undefined,
    actualizando: pacienteQuery.cargando && pacienteQuery.data !== undefined,
    noEncontrado: pacienteQuery.errorStatus === 404,
    errorPaciente: pacienteQuery.errorStatus === 404 ? null : pacienteQuery.error,
    totalEstudios: estudiosResumenQuery.data?.totalCount,
    totalInternaciones: internacionesResumenQuery.data?.totalCount,
    internacionActiva:
      internacionActivaQuery.errorStatus === 404
        ? null
        : internacionActivaQuery.data && typeof internacionActivaQuery.data === 'object'
          ? internacionActivaQuery.data
          : null,
    recargarPaciente,
    recargarTotalEstudios,
    guardarDatos,
    guardarContacto,
    borrarContacto,
  }
}
