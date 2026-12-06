import { useState } from 'react'
import {
  listarInternacionesPorPacienteRequest,
  obtenerInternacionActivaRequest,
  type InternacionDetalle,
  type PaginatedListOfInternacionResumenDto,
} from '@/features/internaciones'
import { useApiQuery } from '@/hooks/useApiQuery'
import { obtenerOCrearMedicoDeCabecera } from '../api/catalogosApi'
import {
  agregarContacto,
  crearEstudio,
  eliminarContacto,
  eliminarEstudio,
  listarEstudiosRequest,
  modificarContacto,
  modificarPaciente,
  obtenerPacienteRequest,
  reemplazarFactoresDeRiesgo,
  type ContactoInput,
  type CrearEstudioPayload,
  type Estudio,
  type ModificarPacientePayload,
  type PacienteDetalle,
  type PaginatedList,
} from '../api/pacientesApi'

const ESTUDIOS_PAGE_SIZE = 10

/**
 * Estado de la ficha clínica de un paciente y sus estudios complementarios.
 */
export function usePacienteDetalle(id: string | undefined) {
  const [pacienteVersion, setPacienteVersion] = useState(0)
  const [estudiosVersion, setEstudiosVersion] = useState(0)
  const [estudiosPage, setEstudiosPage] = useState(1)

  const habilitado = Boolean(id)

  const pacienteQuery = useApiQuery<PacienteDetalle>(obtenerPacienteRequest(id ?? ''), {
    deps: [pacienteVersion],
    enabled: habilitado,
  })

  const estudiosQuery = useApiQuery<PaginatedList<Estudio>>(
    listarEstudiosRequest(id ?? '', { page: estudiosPage, pageSize: ESTUDIOS_PAGE_SIZE }),
    {
      deps: [estudiosVersion],
      enabled: habilitado,
    },
  )

  const internacionActivaQuery = useApiQuery<InternacionDetalle>(
    obtenerInternacionActivaRequest(id ?? ''),
    {
      deps: [pacienteVersion],
      enabled: habilitado,
    },
  )

  const internacionesResumenQuery = useApiQuery<PaginatedListOfInternacionResumenDto>(
    listarInternacionesPorPacienteRequest(id ?? '', { page: 1, pageSize: 1 }),
    {
      deps: [pacienteVersion],
      enabled: habilitado,
    },
  )

  const recargarPaciente = () => setPacienteVersion((v) => v + 1)
  const recargarEstudios = () => setEstudiosVersion((v) => v + 1)

  const guardarDatos = async (
    datos: Omit<ModificarPacientePayload, 'medicoDeCabeceraId'> & {
      medicoDeCabeceraNombre: string
      factorDeRiesgoIds: number[]
    },
  ) => {
    if (!id) return
    const medicoId = datos.medicoDeCabeceraNombre.trim()
      ? await obtenerOCrearMedicoDeCabecera(datos.medicoDeCabeceraNombre.trim())
      : null

    await modificarPaciente(id, {
      nombre: datos.nombre,
      apellido: datos.apellido,
      dni: datos.dni,
      fechaNacimiento: datos.fechaNacimiento,
      sexo: datos.sexo,
      antecedentes: datos.antecedentes,
      medicoDeCabeceraId: medicoId,
    })

    await reemplazarFactoresDeRiesgo(id, datos.factorDeRiesgoIds)
    recargarPaciente()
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

  const agregarEstudio = async (datos: CrearEstudioPayload) => {
    if (!id) return
    await crearEstudio(id, datos)
    setEstudiosPage(1)
    recargarEstudios()
  }

  const borrarEstudio = async (estudioId: string) => {
    if (!id) return
    await eliminarEstudio(id, estudioId)
    if ((estudiosQuery.data?.items.length ?? 0) <= 1 && estudiosPage > 1) {
      setEstudiosPage((p) => Math.max(1, p - 1))
    } else {
      recargarEstudios()
    }
  }

  return {
    paciente: pacienteQuery.data ?? null,
    cargandoInicial: pacienteQuery.cargando && pacienteQuery.data === undefined,
    actualizando: pacienteQuery.cargando && pacienteQuery.data !== undefined,
    noEncontrado: pacienteQuery.errorStatus === 404,
    errorPaciente: pacienteQuery.errorStatus === 404 ? null : pacienteQuery.error,
    estudios: estudiosQuery.data?.items ?? [],
    estudiosPage,
    setEstudiosPage,
    totalEstudios: estudiosQuery.data?.totalCount,
    estudiosTotalPages: Math.max(1, estudiosQuery.data?.totalPages ?? 1),
    cargandoEstudios: estudiosQuery.cargando && estudiosQuery.data === undefined,
    actualizandoEstudios: estudiosQuery.cargando && estudiosQuery.data !== undefined,
    errorEstudios: estudiosQuery.error,
    totalInternaciones: internacionesResumenQuery.data?.totalCount,
    internacionActiva:
      internacionActivaQuery.errorStatus === 404
        ? null
        : internacionActivaQuery.data && typeof internacionActivaQuery.data === 'object'
          ? internacionActivaQuery.data
          : null,
    recargarPaciente,
    recargarEstudios,
    guardarDatos,
    guardarContacto,
    borrarContacto,
    agregarEstudio,
    borrarEstudio,
  }
}
