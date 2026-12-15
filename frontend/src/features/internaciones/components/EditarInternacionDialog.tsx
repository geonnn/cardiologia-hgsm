import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { ArrowLeftRightIcon } from 'lucide-react'
import { DateTimePicker } from '@/components/form/DateTimePicker'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
import { useBloqueoAccion } from '@/hooks/useBloqueoAccion'
import { mensajeDeError } from '@/lib/api'
import { inputLocalAIsoUtc, isoAInputLocal } from '@/lib/fechas'
import {
  listarCamasInternacionRequest,
  listarMotivosInternacionRequest,
  listarObrasSocialesRequest,
  obtenerInternacionRequest,
  type CamaDto,
  type InternacionDetalle,
  type Manejo,
  type ModificarInternacionPayload,
  type MotivoInternacionDto,
  type ObraSocialDto,
} from '../api/internacionesApi'
import { MANEJOS, MAX_LONGITUD_AISLAMIENTO } from '../constants'
import { validarModificarInternacion, type ErroresModificarInternacion } from '../validaciones'
import { MotivosCombobox } from './MotivosCombobox'

const SIN_SELECCION = '__ninguna__'

interface EditarInternacionDialogProps {
  open: boolean
  internacion: InternacionDetalle
  onOpenChange: (open: boolean) => void
  onGuardar: (payload: ModificarInternacionPayload) => Promise<unknown>
}

/** Modal de edición de internación activa y pase o intercambio (swap) de cama (HU-20 / RF-49). */
export function EditarInternacionDialog({
  open,
  internacion,
  onOpenChange,
  onGuardar,
}: EditarInternacionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl lg:max-w-5xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold text-primary">
            Modificar internación
          </DialogTitle>
          <DialogDescription>
            Editá datos clínicos, motivos o reasigná la cama de{' '}
            <strong className="text-foreground">
              {internacion.paciente.apellido}, {internacion.paciente.nombre}
            </strong>
            .
          </DialogDescription>
        </DialogHeader>

        <EditarInternacionForm
          internacion={internacion}
          onSubmit={async (payload, seLiberaronCamasAisladas) => {
            await onGuardar(payload)
            onOpenChange(false)
            if (seLiberaronCamasAisladas) {
              toast.warning(
                'Se liberaron las camas bloqueadas por aislamiento y se limpió el aislamiento de los pacientes afectados. Recordá volver a registrarlos desde la modificación de internación si siguen siendo necesarios.',
                { duration: 10000 },
              )
            }
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function EditarInternacionForm({
  internacion,
  onSubmit,
}: {
  internacion: InternacionDetalle
  onSubmit: (payload: ModificarInternacionPayload, seLiberaronCamasAisladas: boolean) => Promise<void>
}) {
  const camasQuery = useApiQuery<CamaDto[]>(listarCamasInternacionRequest())
  const motivosQuery = useApiQuery<MotivoInternacionDto[]>(listarMotivosInternacionRequest())
  const obrasSocialesQuery = useApiQuery<ObraSocialDto[]>(listarObrasSocialesRequest())

  const [camaId, setCamaId] = useState(internacion.cama.id)
  const [fechaInternacion, setFechaInternacion] = useState(() =>
    isoAInputLocal(internacion.fechaInternacion),
  )
  const [fechaInvalida, setFechaInvalida] = useState(false)
  const [manejo, setManejo] = useState<Manejo>(internacion.manejo)
  const [motivoIds, setMotivoIds] = useState<number[]>(
    internacion.motivosInternacion.map((m) => m.id),
  )
  const [obraSocialId, setObraSocialId] = useState<string>(
    internacion.obraSocial ? String(internacion.obraSocial.id) : '',
  )
  const [aislamiento, setAislamiento] = useState(internacion.aislamiento ?? '')
  // Parte de la cama que la internación ya tiene bloqueada: si se deja en "Ninguna", se libera
  const [camaAislamientoId, setCamaAislamientoId] = useState(internacion.camaAislamiento?.id ?? '')
  const [enfermedadActual, setEnfermedadActual] = useState(internacion.enfermedadActual)
  const [parametrosAntropometria, setParametrosAntropometria] = useState(
    internacion.parametrosAntropometria ?? '',
  )
  const [tratamientoPrevio, setTratamientoPrevio] = useState(internacion.tratamientoPrevio ?? '')
  const [observaciones, setObservaciones] = useState(internacion.observaciones ?? '')

  const [errores, setErrores] = useState<ErroresModificarInternacion>({})
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const { ejecutando: enviando, ejecutar: ejecutarGuardado } = useBloqueoAccion()

  const camas = camasQuery.data ?? []
  const camasDisponibles = camas.filter(
    (c) => c.estado === 'Disponible' && c.id !== internacion.cama.id,
  )
  const camasOcupadasOtras = camas.filter(
    (c) => c.estado === 'Ocupada' && c.id !== internacion.cama.id,
  )
  // Solo se puede bloquear por aislamiento una cama del mismo sector que la asignada.
  // La cama bloqueada actualmente no figura como disponible, así que se agrega aparte.
  const sectorDeCama = (id: string) =>
    camas.find((c) => c.id === id)?.sector ??
    (id === internacion.cama.id ? internacion.cama.sector : undefined)
  const sectorAsignado = sectorDeCama(camaId)
  const camaAislamientoActual = internacion.camaAislamiento
  const camasParaAislamiento = [
    ...(camaAislamientoActual && camaAislamientoActual.sector === sectorAsignado
      ? [camaAislamientoActual]
      : []),
    ...camasDisponibles.filter(
      (c) =>
        c.id !== camaId && c.id !== camaAislamientoActual?.id && c.sector === sectorAsignado,
    ),
  ]
  const camaDestinoSwap = camasOcupadasOtras.find((c) => c.id === camaId)

  // En un swap se liberan las camas aisladas de ambos pacientes: se consulta la internación
  // del otro paciente para saber si tiene una y pedir confirmación antes de guardar.
  const internacionDestinoId = camaDestinoSwap?.ocupante?.internacionId ?? ''
  const internacionDestinoQuery = useApiQuery<InternacionDetalle>(
    obtenerInternacionRequest(internacionDestinoId),
    { enabled: Boolean(internacionDestinoId), resetOnKeyChange: true },
  )
  const internacionDestinoData =
    internacionDestinoQuery.data?.id === internacionDestinoId
      ? internacionDestinoQuery.data
      : undefined
  const cargandoSwapDestino = Boolean(camaDestinoSwap && internacionDestinoQuery.cargando)
  const errorSwapDestino = camaDestinoSwap ? internacionDestinoQuery.error : null
  const camasAisladasALiberar = camaDestinoSwap
    ? [
        internacion.camaAislamiento && {
          cama: internacion.camaAislamiento,
          paciente: `${internacion.paciente.apellido}, ${internacion.paciente.nombre}`,
        },
        internacionDestinoData?.camaAislamiento && {
          cama: internacionDestinoData.camaAislamiento,
          paciente: `${internacionDestinoData.paciente.apellido}, ${internacionDestinoData.paciente.nombre}`,
        },
      ].filter((x) => Boolean(x))
    : []
  const [confirmarSwapAbierto, setConfirmarSwapAbierto] = useState(false)

  const obrasSociales = obrasSocialesQuery.data ?? []
  const obraSocialActualFueraDeLista =
    internacion.obraSocial && !obrasSociales.some((os) => os.id === internacion.obraSocial?.id)
      ? internacion.obraSocial
      : null

  const catalogosError = camasQuery.error ?? motivosQuery.error ?? obrasSocialesQuery.error

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (enviando || cargandoSwapDestino || errorSwapDestino) return
    setErrorServidor(null)

    const validacion = validarModificarInternacion({
      camaId,
      fechaInternacion,
      motivoInternacionIds: motivoIds,
      enfermedadActual,
      aislamiento,
      camaAislamientoId,
    })
    if (fechaInvalida) delete validacion.fechaInternacion
    setErrores(validacion)
    if (Object.keys(validacion).length > 0 || fechaInvalida) {
      if (fechaInvalida && !validacion.camaId) {
        document.getElementById('editar-int-fecha')?.focus()
      }
      return
    }

    // Swap con camas aisladas: confirmar antes de liberarlas
    if (camasAisladasALiberar.length > 0) {
      setConfirmarSwapAbierto(true)
      return
    }

    void guardar()
  }

  const guardar = async () => {
    try {
      await ejecutarGuardado(async () => {
        await onSubmit({
          camaId,
          fechaInternacion: inputLocalAIsoUtc(fechaInternacion),
          manejo,
          enfermedadActual: enfermedadActual.trim(),
          motivoInternacionIds: motivoIds,
          obraSocialId: obraSocialId ? Number(obraSocialId) : null,
          aislamiento: aislamiento.trim() || null,
          // En un swap el backend libera las camas aisladas de ambos pacientes
          camaAislamientoId: camaDestinoSwap ? null : camaAislamientoId || null,
          parametrosAntropometria: parametrosAntropometria.trim() || null,
          tratamientoPrevio: tratamientoPrevio.trim() || null,
          observaciones: observaciones.trim() || null,
        }, camasAisladasALiberar.length > 0)
        setConfirmarSwapAbierto(false)
      }, 'en-exito')
    } catch (err: unknown) {
      setConfirmarSwapAbierto(false)
      setErrorServidor(mensajeDeError(err))
    }
  }

  return (
    <form noValidate onSubmit={enviar} className="@container/dialog grid gap-4" aria-busy={enviando}>
      {(errorServidor || errorSwapDestino || catalogosError) && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errorServidor ??
            (errorSwapDestino
              ? `No se pudo verificar la cama de destino para el intercambio: ${errorSwapDestino}`
              : `No se pudieron cargar los catálogos: ${catalogosError}`)}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 @[760px]/dialog:grid-cols-12">
        {/* Columna izquierda: ubicación, motivos y enfermedad actual */}
        <FieldGroup className="min-w-0 gap-3.5 @[760px]/dialog:col-span-7">
          <p className="text-sm font-bold tracking-wide text-primary uppercase">
            Ubicación y datos de ingreso
          </p>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Field data-invalid={errores.camaId ? true : undefined}>
              <FieldLabel htmlFor="editar-int-cama">
                Cama asignada <span className="text-destructive">*</span>
              </FieldLabel>
              <Select
                value={camaId}
                onValueChange={(nuevaCamaId) => {
                  setCamaId(nuevaCamaId)
                  // La cama de aislamiento deja de valer si es la misma o quedó en otro sector
                  const sectorAislamiento =
                    camaAislamientoId === camaAislamientoActual?.id
                      ? camaAislamientoActual.sector
                      : sectorDeCama(camaAislamientoId)
                  if (
                    camaAislamientoId === nuevaCamaId ||
                    (camaAislamientoId && sectorAislamiento !== sectorDeCama(nuevaCamaId))
                  ) {
                    setCamaAislamientoId('')
                  }
                }}
              >
                <SelectTrigger
                  id="editar-int-cama"
                  aria-invalid={errores.camaId ? true : undefined}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Cama actual</SelectLabel>
                    <SelectItem value={internacion.cama.id}>
                      {internacion.cama.sector} #{internacion.cama.numeroCama} (Actual)
                    </SelectItem>
                  </SelectGroup>

                  {camasDisponibles.length > 0 && (
                    <>
                      <SelectSeparator />
                      <SelectGroup>
                        <SelectLabel>Camas disponibles (pase)</SelectLabel>
                        {camasDisponibles.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.sector} #{c.numeroCama} — Disponible
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </>
                  )}

                  {camasOcupadasOtras.length > 0 && (
                    <>
                      <SelectSeparator />
                      <SelectGroup>
                        <SelectLabel>Camas ocupadas (intercambio)</SelectLabel>
                        {camasOcupadasOtras.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.sector} #{c.numeroCama} —{' '}
                            {c.ocupante
                              ? `Ocupada por ${c.ocupante.apellido}, ${c.ocupante.nombre}`
                              : 'Ocupada'}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </>
                  )}
                </SelectContent>
              </Select>
              {errores.camaId && <FieldError>{errores.camaId}</FieldError>}
            </Field>

            <Field>
              <FieldLabel htmlFor="editar-int-manejo">
                Manejo de la internación <span className="text-destructive">*</span>
              </FieldLabel>
              <Select value={manejo} onValueChange={(v) => setManejo(v as Manejo)}>
                <SelectTrigger id="editar-int-manejo">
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
          </div>

          {camaDestinoSwap && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/45 dark:text-amber-100">
              <ArrowLeftRightIcon className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-400" />
              <span>
                <strong>Intercambio automático (swap):</strong> al guardar,{' '}
                <strong>
                  {internacion.paciente.apellido}, {internacion.paciente.nombre}
                </strong>{' '}
                pasará a{' '}
                <strong>
                  {camaDestinoSwap.sector} #{camaDestinoSwap.numeroCama}
                </strong>{' '}
                y{' '}
                <strong>
                  {camaDestinoSwap.ocupante
                    ? `${camaDestinoSwap.ocupante.apellido}, ${camaDestinoSwap.ocupante.nombre}`
                    : 'el paciente ocupante'}
                </strong>{' '}
                pasará a{' '}
                <strong>
                  {internacion.cama.sector} #{internacion.cama.numeroCama}
                </strong>
                . Las camas bloqueadas por aislamiento y el aislamiento de los pacientes que las
                tenían se liberarán.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Field data-invalid={errores.fechaInternacion || fechaInvalida ? true : undefined}>
              <FieldLabel htmlFor="editar-int-fecha">
                Fecha y hora de ingreso <span className="text-destructive">*</span>
              </FieldLabel>
              <DateTimePicker
                id="editar-int-fecha"
                required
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
              {errores.fechaInternacion && <FieldError>{errores.fechaInternacion}</FieldError>}
            </Field>

            <Field>
              <FieldLabel htmlFor="editar-int-obra-social">Obra social (opcional)</FieldLabel>
              <Select
                value={obraSocialId || SIN_SELECCION}
                onValueChange={(v) => setObraSocialId(v === SIN_SELECCION ? '' : v)}
              >
                <SelectTrigger id="editar-int-obra-social">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SIN_SELECCION}>Sin obra social</SelectItem>
                  {obraSocialActualFueraDeLista && (
                    <SelectItem value={String(obraSocialActualFueraDeLista.id)}>
                      {obraSocialActualFueraDeLista.nombre}
                    </SelectItem>
                  )}
                  {obrasSociales.map((os) => (
                    <SelectItem key={os.id} value={String(os.id)}>
                      {os.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <Separator />
          <p className="text-sm font-bold tracking-wide text-primary uppercase">
            Motivo y cuadro clínico
          </p>

          <MotivosCombobox
            options={motivosQuery.data ?? []}
            selectedIds={motivoIds}
            error={errores.motivoInternacionIds}
            onChange={setMotivoIds}
          />

          <Field data-invalid={errores.enfermedadActual ? true : undefined}>
            <FieldLabel htmlFor="editar-int-enfermedad">
              Enfermedad actual <span className="text-destructive">*</span>
            </FieldLabel>
            <Textarea
              id="editar-int-enfermedad"
              rows={3}
              value={enfermedadActual}
              onChange={(e) => setEnfermedadActual(e.target.value)}
              aria-invalid={errores.enfermedadActual ? true : undefined}
            />
            {errores.enfermedadActual && <FieldError>{errores.enfermedadActual}</FieldError>}
          </Field>
        </FieldGroup>

        {/* Columna derecha: aislamiento y datos clínicos complementarios */}
        <FieldGroup className="min-w-0 gap-3.5 border-t pt-4 @[760px]/dialog:col-span-5 @[760px]/dialog:border-t-0 @[760px]/dialog:border-l @[760px]/dialog:pt-0 @[760px]/dialog:pl-5">
          <p className="text-sm font-bold tracking-wide text-primary uppercase">
            Aislamiento y datos complementarios
          </p>

          <Field data-invalid={errores.aislamiento ? true : undefined}>
            <FieldLabel htmlFor="editar-int-aislamiento">Aislamiento (opcional)</FieldLabel>
            <Input
              id="editar-int-aislamiento"
              maxLength={MAX_LONGITUD_AISLAMIENTO}
              className="h-10"
              value={aislamiento}
              onChange={(e) => setAislamiento(e.target.value)}
              aria-invalid={errores.aislamiento ? true : undefined}
            />
            {errores.aislamiento && <FieldError>{errores.aislamiento}</FieldError>}
          </Field>

          <Field data-invalid={errores.camaAislamientoId ? true : undefined}>
            <FieldLabel htmlFor="editar-int-cama-aisl">
              Bloquear cama por aislamiento (opcional)
            </FieldLabel>
            <Select
              value={camaDestinoSwap ? SIN_SELECCION : camaAislamientoId || SIN_SELECCION}
              disabled={Boolean(camaDestinoSwap)}
              onValueChange={(v) => setCamaAislamientoId(v === SIN_SELECCION ? '' : v)}
            >
              <SelectTrigger
                id="editar-int-cama-aisl"
                aria-invalid={errores.camaAislamientoId ? true : undefined}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SIN_SELECCION}>Ninguna</SelectItem>
                {camasParaAislamiento.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.sector} #{c.numeroCama}
                    {c.id === camaAislamientoActual?.id && ' (actual)'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {camaDestinoSwap && (
              <FieldDescription>
                En un intercambio de camas no se puede elegir. Asignala de nuevo después del swap.
              </FieldDescription>
            )}
            {!camaDestinoSwap && camaAislamientoActual && !camaAislamientoId && (
              <FieldDescription>
                Al guardar se desbloqueará la cama {camaAislamientoActual.sector} #
                {camaAislamientoActual.numeroCama} y pasará a estado Disponible.
              </FieldDescription>
            )}
            {errores.camaAislamientoId && <FieldError>{errores.camaAislamientoId}</FieldError>}
          </Field>

          <Separator />

          <Field>
            <FieldLabel htmlFor="editar-int-parametros">Parámetros / Antropometría</FieldLabel>
            <Textarea
              id="editar-int-parametros"
              rows={2}
              value={parametrosAntropometria}
              onChange={(e) => setParametrosAntropometria(e.target.value)}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="editar-int-trat-previo">Tratamiento previo</FieldLabel>
            <Textarea
              id="editar-int-trat-previo"
              rows={2}
              value={tratamientoPrevio}
              onChange={(e) => setTratamientoPrevio(e.target.value)}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="editar-int-obs">Observaciones</FieldLabel>
            <Textarea
              id="editar-int-obs"
              rows={2}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
            />
          </Field>
        </FieldGroup>
      </div>

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" size="lg" className="h-10 px-4" disabled={enviando}>
            Cancelar
          </Button>
        </DialogClose>
        <Button
          type="submit"
          variant="brand"
          size="lg"
          className="h-10 px-4"
          disabled={enviando || cargandoSwapDestino || Boolean(errorSwapDestino)}
        >
          {enviando
            ? 'Guardando…'
            : cargandoSwapDestino
              ? 'Verificando intercambio…'
              : 'Guardar cambios'}
        </Button>
      </DialogFooter>

      <AlertDialog
        open={confirmarSwapAbierto}
        onOpenChange={(abierto) => !enviando && setConfirmarSwapAbierto(abierto)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-extrabold text-primary">
              ¿Confirmar intercambio de camas?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="grid gap-2">
                <p>
                  Al hacer el swap se van a liberar estas camas bloqueadas por aislamiento y se
                  quitará el aislamiento de esas internaciones:
                </p>
                <ul className="list-disc pl-5">
                  {camasAisladasALiberar.map((item) =>
                    item ? (
                      <li key={item.cama.id}>
                        <strong>
                          {item.cama.sector} #{item.cama.numeroCama}
                        </strong>{' '}
                        (de {item.paciente})
                      </li>
                    ) : null,
                  )}
                </ul>
                <p>
                  Después vas a poder volver a registrarlos desde la modificación de internación si
                  sigue siendo necesario.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              size="lg"
              className="h-10 px-4"
              disabled={enviando || !confirmarSwapAbierto}
            >
              Volver
            </AlertDialogCancel>
            <AlertDialogAction
              size="lg"
              className="h-10 px-4"
              disabled={enviando || !confirmarSwapAbierto}
              onClick={(e) => {
                e.preventDefault()
                void guardar()
              }}
            >
              {enviando ? 'Confirmando…' : 'Confirmar swap'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  )
}
