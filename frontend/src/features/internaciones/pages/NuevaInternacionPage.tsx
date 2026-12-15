import { useState, type FormEvent } from 'react'
import { AlertTriangleIcon, ArrowLeftIcon, ExternalLinkIcon } from 'lucide-react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { DateTimePicker } from '@/components/form/DateTimePicker'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { useApiQuery } from '@/hooks/useApiQuery'
import { mensajeDeError } from '@/lib/api'
import { ahoraInputLocal, inputLocalAIsoUtc } from '@/lib/fechas'
import {
  crearInternacion,
  listarCamasInternacionRequest,
  listarMotivosInternacionRequest,
  listarObrasSocialesRequest,
  obtenerInternacionActivaRequest,
  obtenerPacientePorIdRequest,
  type CamaDto,
  type InternacionDetalle,
  type Manejo,
  type MotivoInternacionDto,
  type ObraSocialDto,
  type PacienteDetalleDto,
} from '../api/internacionesApi'
import { MotivosCombobox } from '../components/MotivosCombobox'
import { NuevoPacienteRapidoDialog } from '../components/NuevoPacienteRapidoDialog'
import { PacienteBuscador, type PacienteSeleccionado } from '../components/PacienteBuscador'
import { MANEJOS, MAX_LONGITUD_AISLAMIENTO } from '../constants'
import { validarNuevaInternacion, type ErroresNuevaInternacion } from '../validaciones'

const SIN_SELECCION = '__ninguna__'

/** Formulario de alta de internación de un paciente (HU-19 / RF-47). */
export function NuevaInternacionPage() {
  const { key } = useLocation()
  return <NuevaInternacionForm key={key} />
}

function NuevaInternacionForm() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const camaIdInicial = searchParams.get('camaId') ?? ''
  const pacienteIdInicial = searchParams.get('pacienteId') ?? ''
  const desde = searchParams.get('desde') ?? ''

  // Catálogos y precargas
  const camasQuery = useApiQuery<CamaDto[]>(listarCamasInternacionRequest('Disponible'))
  const motivosQuery = useApiQuery<MotivoInternacionDto[]>(listarMotivosInternacionRequest())
  const obrasSocialesQuery = useApiQuery<ObraSocialDto[]>(listarObrasSocialesRequest())
  const pacientePrefijadoQuery = useApiQuery<PacienteDetalleDto>(
    obtenerPacientePorIdRequest(pacienteIdInicial),
    { enabled: Boolean(pacienteIdInicial) },
  )

  // Estado del formulario
  const [pacienteElegido, setPacienteElegido] = useState<PacienteSeleccionado | null>(null)
  const [nuevoPacienteAbierto, setNuevoPacienteAbierto] = useState(false)
  const [busquedaInicialPaciente, setBusquedaInicialPaciente] = useState('')
  const [camaId, setCamaId] = useState(camaIdInicial)
  const [manejoManual, setManejoManual] = useState<Manejo | null>(null)
  const [fechaInternacion, setFechaInternacion] = useState(ahoraInputLocal)
  const [fechaInvalida, setFechaInvalida] = useState(false)
  const [motivoIds, setMotivoIds] = useState<number[]>([])
  const [enfermedadActual, setEnfermedadActual] = useState('')
  const [obraSocialId, setObraSocialId] = useState('')
  const [aislamiento, setAislamiento] = useState('')
  const [camaAislamientoId, setCamaAislamientoId] = useState('')
  const [parametrosAntropometria, setParametrosAntropometria] = useState('')
  const [tratamientoPrevio, setTratamientoPrevio] = useState('')
  const [tratamientoActual, setTratamientoActual] = useState('')
  const [observaciones, setObservaciones] = useState('')

  const [errores, setErrores] = useState<ErroresNuevaInternacion>({})
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const pacienteEfectivo: PacienteSeleccionado | null =
    pacienteElegido ??
    (pacientePrefijadoQuery.data
      ? {
          id: pacientePrefijadoQuery.data.id,
          nombre: pacientePrefijadoQuery.data.nombre,
          apellido: pacientePrefijadoQuery.data.apellido,
          dni: pacientePrefijadoQuery.data.dni,
          edad: pacientePrefijadoQuery.data.edad,
          sexo: pacientePrefijadoQuery.data.sexo,
        }
      : null)

  // Verificar proactivamente si el paciente ya posee internación activa (204 / 404 = no tiene)
  const pacienteIdSeleccionado = pacienteEfectivo?.id ?? ''
  const internacionActivaQuery = useApiQuery<InternacionDetalle>(
    obtenerInternacionActivaRequest(pacienteIdSeleccionado),
    { enabled: Boolean(pacienteIdSeleccionado), resetOnKeyChange: true },
  )
  const internacionActivaExistente =
    !pacienteIdSeleccionado || internacionActivaQuery.errorStatus === 404
      ? null
      : internacionActivaQuery.data && typeof internacionActivaQuery.data === 'object'
        ? internacionActivaQuery.data
        : null

  const camasDisponibles = camasQuery.data ?? []
  const camasUco = camasDisponibles.filter((c) => c.sector === 'UCO')
  const camasSala = camasDisponibles.filter((c) => c.sector === 'Sala')
  const camaSeleccionada = camasDisponibles.find((c) => c.id === camaId)
  // Solo se puede bloquear por aislamiento una cama del mismo sector que la asignada
  const camasParaAislamiento = camaSeleccionada
    ? camasDisponibles.filter((c) => c.id !== camaId && c.sector === camaSeleccionada.sector)
    : []

  // RF-47: por defecto toma el sector de la cama elegida hasta que el usuario lo cambie explícitamente
  const manejoEfectivo: Manejo = manejoManual ?? camaSeleccionada?.sector ?? 'UCO'

  const catalogosError =
    camasQuery.error ??
    motivosQuery.error ??
    obrasSocialesQuery.error ??
    (pacienteIdInicial ? pacientePrefijadoQuery.error : null)

  const volver = () => {
    if (desde === 'inicio') {
      navigate('/')
    } else if (desde === 'camas') {
      navigate('/camas')
    } else if (desde === 'pacientes') {
      navigate('/pacientes')
    } else if (pacienteIdInicial) {
      navigate(`/pacientes/${pacienteIdInicial}`)
    } else {
      navigate('/camas')
    }
  }

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (enviando || internacionActivaExistente) return
    setErrorServidor(null)

    const pacienteId = pacienteEfectivo?.id ?? ''
    const validacion = validarNuevaInternacion({
      pacienteId,
      camaId,
      fechaInternacion,
      motivoInternacionIds: motivoIds,
      enfermedadActual,
      aislamiento,
      camaAislamientoId,
    })
    setErrores(validacion)
    if (Object.keys(validacion).length > 0 || fechaInvalida) {
      if (fechaInvalida && !validacion.pacienteId && !validacion.camaId) {
        document.getElementById('nueva-int-fecha')?.focus()
      }
      return
    }

    setEnviando(true)
    try {
      const nuevaId = await crearInternacion({
        pacienteId,
        camaId,
        manejo: manejoEfectivo,
        fechaInternacion: fechaInternacion ? inputLocalAIsoUtc(fechaInternacion) : null,
        motivoInternacionIds: motivoIds,
        enfermedadActual: enfermedadActual.trim(),
        obraSocialId: obraSocialId ? Number(obraSocialId) : null,
        aislamiento: aislamiento.trim() || null,
        camaAislamientoId: camaAislamientoId || null,
        parametrosAntropometria: parametrosAntropometria.trim() || null,
        tratamientoPrevio: tratamientoPrevio.trim() || null,
        tratamientoActual: tratamientoActual.trim() || null,
        observaciones: observaciones.trim() || null,
      })

      toast.success('Internación registrada correctamente')
      const destinoDetalle =
        desde === 'inicio' || desde === 'pacientes'
          ? `/internaciones/${nuevaId}?desde=${desde}`
          : `/internaciones/${nuevaId}`
      navigate(destinoDetalle, { replace: true })
    } catch (err: unknown) {
      setErrorServidor(mensajeDeError(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-4">
      <div className="flex flex-col gap-2">
        <div>
          <Button type="button" variant="outline" size="sm" onClick={volver}>
            <ArrowLeftIcon className="size-4" />
            <span>
              {desde === 'inicio'
                ? 'Volver al inicio'
                : desde === 'camas'
                  ? 'Volver a camas'
                  : desde === 'pacientes'
                    ? 'Volver a pacientes'
                    : pacienteIdInicial
                      ? 'Volver a la ficha del paciente'
                      : 'Volver a camas'}
            </span>
          </Button>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-primary">
            Nueva internación
          </h1>
          <p className="text-sm text-muted-foreground">
            Los campos marcados con <span className="text-destructive">*</span> son obligatorios.
          </p>
        </div>
      </div>

      {(errorServidor || catalogosError) && (
        <div className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" />
          <span>{errorServidor ?? `No se pudieron cargar los datos: ${catalogosError}`}</span>
        </div>
      )}

      {internacionActivaExistente && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/45 dark:text-amber-100">
          <div className="flex items-start gap-2.5">
            <AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-400" />
            <span>
              Este paciente ya tiene una <strong>internación activa</strong> en{' '}
              <strong>
                {internacionActivaExistente.cama.sector} #
                {internacionActivaExistente.cama.numeroCama}
              </strong>
              . No es posible abrir una segunda internación simultánea.
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate(`/internaciones/${internacionActivaExistente.id}`)}
          >
            <ExternalLinkIcon className="size-3.5" />
            <span>Ver internación actual</span>
          </Button>
        </div>
      )}

      <Card className="gap-0 py-0">
        <form noValidate onSubmit={enviar} aria-busy={enviando}>
          <CardContent className="@container/form p-5 @[960px]/main:p-6">
            <div className="grid grid-cols-1 gap-6 @[920px]/form:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              {/* Columna izquierda: datos obligatorios y cuadro de ingreso */}
              <div className="flex min-w-0 flex-col gap-5">
                {/* 1. Paciente y ubicación */}
                <FieldGroup className="gap-3.5">
                  <h2 className="text-sm font-bold tracking-wide text-primary uppercase">
                    1. Paciente y ubicación
                  </h2>

                  <PacienteBuscador
                    seleccionado={pacienteEfectivo}
                    bloqueado={Boolean(pacienteIdInicial && pacientePrefijadoQuery.data)}
                    error={errores.pacienteId}
                    onSeleccionar={(paciente) => {
                      setPacienteElegido(paciente)
                      if (paciente && errores.pacienteId) {
                        setErrores((prev) => ({ ...prev, pacienteId: undefined }))
                      }
                    }}
                    onSolicitarNuevoPaciente={(textoBuscado) => {
                      setBusquedaInicialPaciente(textoBuscado)
                      setNuevoPacienteAbierto(true)
                    }}
                  />

                  <div className="grid grid-cols-1 gap-3.5 @[420px]/field-group:grid-cols-2 @[615px]/field-group:grid-cols-3">
                    <Field data-invalid={errores.camaId ? true : undefined}>
                      <FieldLabel htmlFor="nueva-int-cama">
                        <span>
                          Cama <span className="text-destructive">*</span>
                        </span>
                      </FieldLabel>
                      <Select
                        value={camaSeleccionada ? camaId : ''}
                        disabled={camasQuery.cargando || camasDisponibles.length === 0}
                        onValueChange={(nuevaCama) => {
                          setCamaId(nuevaCama)
                          // La cama de aislamiento deja de valer si es la misma o quedó en otro sector
                          const sectorNuevo = camasDisponibles.find((c) => c.id === nuevaCama)?.sector
                          const camaAislamiento = camasDisponibles.find((c) => c.id === camaAislamientoId)
                          if (
                            camaAislamientoId === nuevaCama ||
                            (camaAislamiento && camaAislamiento.sector !== sectorNuevo)
                          ) {
                            setCamaAislamientoId('')
                          }
                        }}
                      >
                        <SelectTrigger
                          id="nueva-int-cama"
                          aria-invalid={errores.camaId ? true : undefined}
                        >
                          <SelectValue
                            placeholder={
                              camasQuery.cargando
                                ? 'Cargando camas…'
                                : camasDisponibles.length === 0
                                  ? 'No hay camas disponibles'
                                  : 'Seleccionar cama…'
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {camasUco.length > 0 && (
                            <SelectGroup>
                              <SelectLabel>UCO</SelectLabel>
                              {camasUco.map((c) => (
                                <SelectItem key={c.id} value={c.id}>
                                  UCO #{c.numeroCama}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          )}
                          {camasUco.length > 0 && camasSala.length > 0 && <SelectSeparator />}
                          {camasSala.length > 0 && (
                            <SelectGroup>
                              <SelectLabel>Sala</SelectLabel>
                              {camasSala.map((c) => (
                                <SelectItem key={c.id} value={c.id}>
                                  Sala #{c.numeroCama}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          )}
                        </SelectContent>
                      </Select>
                      {errores.camaId && <FieldError>{errores.camaId}</FieldError>}
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="nueva-int-manejo">
                        <span>
                          Manejo de la internación <span className="text-destructive">*</span>
                        </span>
                      </FieldLabel>
                      <Select
                        value={manejoEfectivo}
                        onValueChange={(v) => setManejoManual(v as Manejo)}
                      >
                        <SelectTrigger id="nueva-int-manejo">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {MANEJOS.map((m) => (
                            <SelectItem key={m} value={m}>
                              {m}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>

                    <Field data-invalid={errores.fechaInternacion || fechaInvalida ? true : undefined}>
                      <FieldLabel htmlFor="nueva-int-fecha">Fecha y hora de ingreso</FieldLabel>
                      <DateTimePicker
                        id="nueva-int-fecha"
                        maxAhora
                        className="h-10"
                        value={fechaInternacion}
                        onChange={(val) => {
                          setFechaInternacion(val)
                          if (errores.fechaInternacion) {
                            setErrores((prev) => ({ ...prev, fechaInternacion: undefined }))
                          }
                        }}
                        onInvalidoChange={setFechaInvalida}
                        aria-invalid={errores.fechaInternacion || fechaInvalida ? true : undefined}
                      />
                      {errores.fechaInternacion && (
                        <FieldError>{errores.fechaInternacion}</FieldError>
                      )}
                    </Field>
                  </div>
                </FieldGroup>

                <Separator />

                {/* 2. Motivo y cuadro clínico */}
                <FieldGroup className="gap-3.5">
                  <h2 className="text-sm font-bold tracking-wide text-primary uppercase">
                    2. Motivo y cuadro clínico
                  </h2>

                  <MotivosCombobox
                    options={motivosQuery.data ?? []}
                    selectedIds={motivoIds}
                    error={errores.motivoInternacionIds}
                    onChange={setMotivoIds}
                  />

                  <Field data-invalid={errores.enfermedadActual ? true : undefined}>
                    <FieldLabel htmlFor="nueva-int-enfermedad">
                      Enfermedad actual <span className="text-destructive">*</span>
                    </FieldLabel>
                    <Textarea
                      id="nueva-int-enfermedad"
                      rows={3}
                      value={enfermedadActual}
                      onChange={(e) => setEnfermedadActual(e.target.value)}
                      aria-invalid={errores.enfermedadActual ? true : undefined}
                    />
                    {errores.enfermedadActual && (
                      <FieldError>{errores.enfermedadActual}</FieldError>
                    )}
                  </Field>

                  <div className="grid grid-cols-1 gap-3.5 @[420px]/field-group:grid-cols-2 @[615px]/field-group:grid-cols-3">
                    <Field>
                      <FieldLabel htmlFor="nueva-int-obra-social">Obra social (opcional)</FieldLabel>
                      <Select
                        value={obraSocialId || SIN_SELECCION}
                        onValueChange={(v) => setObraSocialId(v === SIN_SELECCION ? '' : v)}
                      >
                        <SelectTrigger id="nueva-int-obra-social">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={SIN_SELECCION}>Sin obra social</SelectItem>
                          {(obrasSocialesQuery.data ?? []).map((os) => (
                            <SelectItem key={os.id} value={String(os.id)}>
                              {os.nombre}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>

                    <Field data-invalid={errores.aislamiento ? true : undefined}>
                      <FieldLabel htmlFor="nueva-int-aislamiento">Aislamiento (opcional)</FieldLabel>
                      <Input
                        id="nueva-int-aislamiento"
                        maxLength={MAX_LONGITUD_AISLAMIENTO}
                        className="h-10"
                        value={aislamiento}
                        onChange={(e) => setAislamiento(e.target.value)}
                        aria-invalid={errores.aislamiento ? true : undefined}
                      />
                      {errores.aislamiento && <FieldError>{errores.aislamiento}</FieldError>}
                    </Field>

                    <Field data-invalid={errores.camaAislamientoId ? true : undefined}>
                      <FieldLabel htmlFor="nueva-int-cama-aisl">
                        Bloquear cama por aislamiento
                      </FieldLabel>
                      <Select
                        value={camaAislamientoId || SIN_SELECCION}
                        disabled={!camaSeleccionada || camasParaAislamiento.length === 0}
                        onValueChange={(v) => setCamaAislamientoId(v === SIN_SELECCION ? '' : v)}
                      >
                        <SelectTrigger
                          id="nueva-int-cama-aisl"
                          aria-invalid={errores.camaAislamientoId ? true : undefined}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={SIN_SELECCION}>Ninguna</SelectItem>
                          {camasParaAislamiento.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.sector} #{c.numeroCama}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {!camaSeleccionada && (
                        <FieldDescription>Elegí primero la cama del paciente.</FieldDescription>
                      )}
                      {errores.camaAislamientoId && (
                        <FieldError>{errores.camaAislamientoId}</FieldError>
                      )}
                    </Field>
                  </div>
                </FieldGroup>
              </div>

              {/* Columna derecha: datos clínicos opcionales */}
              <div className="flex min-w-0 flex-col gap-3.5 border-t pt-5 @[920px]/form:border-t-0 @[920px]/form:border-l @[920px]/form:pt-0 @[920px]/form:pl-6">
                <FieldGroup className="gap-3.5">
                  <h2 className="text-sm font-bold tracking-wide text-primary uppercase">
                    3. Antropometría, tratamientos y observaciones (opcional)
                  </h2>

                  <Field>
                    <FieldLabel htmlFor="nueva-int-parametros">
                      Parámetros / Antropometría
                    </FieldLabel>
                    <Textarea
                      id="nueva-int-parametros"
                      rows={2}
                      placeholder=""
                      value={parametrosAntropometria}
                      onChange={(e) => setParametrosAntropometria(e.target.value)}
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="nueva-int-trat-previo">Tratamiento previo</FieldLabel>
                    <Textarea
                      id="nueva-int-trat-previo"
                      rows={2}
                      placeholder=""
                      value={tratamientoPrevio}
                      onChange={(e) => setTratamientoPrevio(e.target.value)}
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="nueva-int-trat-actual">
                      Tratamiento actual (primera indicación)
                    </FieldLabel>
                    <Textarea
                      id="nueva-int-trat-actual"
                      rows={3}
                      placeholder=""
                      value={tratamientoActual}
                      onChange={(e) => setTratamientoActual(e.target.value)}
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="nueva-int-obs">Observaciones</FieldLabel>
                    <Textarea
                      id="nueva-int-obs"
                      rows={2}
                      placeholder=""
                      value={observaciones}
                      onChange={(e) => setObservaciones(e.target.value)}
                    />
                  </Field>
                </FieldGroup>
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col-reverse gap-2.5 border-t bg-muted/30 px-5 py-3.5 sm:flex-row sm:flex-wrap sm:justify-end sm:gap-3 sm:px-6">
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="h-10 w-full px-5 sm:w-auto"
              onClick={volver}
              disabled={enviando}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="brand"
              size="lg"
              className="h-10 w-full px-5 font-semibold sm:w-auto"
              disabled={enviando || Boolean(internacionActivaExistente) || camasDisponibles.length === 0}
            >
              {enviando ? 'Registrando internación…' : 'Registrar internación'}
            </Button>
          </CardFooter>
        </form>
      </Card>

      <NuevoPacienteRapidoDialog
        open={nuevoPacienteAbierto}
        valorInicial={busquedaInicialPaciente}
        onOpenChange={setNuevoPacienteAbierto}
        onCreado={(pacienteCreado) => {
          setPacienteElegido(pacienteCreado)
          setErrores((prev) => ({ ...prev, pacienteId: undefined }))
          toast.success('Paciente registrado y seleccionado')
        }}
      />
    </div>
  )
}
