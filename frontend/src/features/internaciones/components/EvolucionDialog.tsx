import { useState, type FormEvent } from 'react'
import { CopyIcon } from 'lucide-react'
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
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { DateTimePicker } from '@/components/form/DateTimePicker'
import { Textarea } from '@/components/ui/textarea'
import { useBloqueoAccion } from '@/hooks/useBloqueoAccion'
import { mensajeDeError } from '@/lib/api'
import { ahoraInputLocal, inputLocalAIsoUtc, isoAInputLocal } from '@/lib/fechas'
import type { Evolucion } from '../api/internacionesApi'
import { validarEvolucion, type ErroresEvolucion } from '../validaciones'

interface EvolucionDialogProps {
  open: boolean
  evolucion?: Evolucion | null
  ultimaEvolucionDetalle?: string | null
  fechaIngresoIso?: string
  onOpenChange: (open: boolean) => void
  onGuardar: (payload: { detalle: string; fecha: string | null }) => Promise<unknown>
}

/** Modal de alta (HU-23 / RF-38) y edición de la última nota de evolución de una internación activa. */
export function EvolucionDialog({
  open,
  evolucion,
  ultimaEvolucionDetalle,
  fechaIngresoIso,
  onOpenChange,
  onGuardar,
}: EvolucionDialogProps) {
  const esEdicion = Boolean(evolucion)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold text-primary">
            {esEdicion ? 'Editar última evolución' : 'Nueva nota de evolución'}
          </DialogTitle>
          <DialogDescription>
            {esEdicion
              ? 'Modificá el detalle y/o la fecha de la última nota de evolución registrada.'
              : 'Documentá la evolución de la internación.'}
          </DialogDescription>
        </DialogHeader>

        <EvolucionForm
          key={evolucion?.id ?? 'nueva'}
          evolucion={evolucion}
          ultimaEvolucionDetalle={ultimaEvolucionDetalle}
          fechaIngresoIso={fechaIngresoIso}
          onSubmit={async (payload) => {
            await onGuardar(payload)
            onOpenChange(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function EvolucionForm({
  evolucion,
  ultimaEvolucionDetalle,
  fechaIngresoIso,
  onSubmit,
}: {
  evolucion?: Evolucion | null
  ultimaEvolucionDetalle?: string | null
  fechaIngresoIso?: string
  onSubmit: (payload: { detalle: string; fecha: string | null }) => Promise<void>
}) {
  const esEdicion = Boolean(evolucion)
  const [fechaInicial] = useState(() =>
    evolucion ? isoAInputLocal(evolucion.fecha) : ahoraInputLocal(),
  )
  const [fecha, setFecha] = useState(fechaInicial)
  const [fechaInvalida, setFechaInvalida] = useState(false)
  const [detalle, setDetalle] = useState(evolucion?.detalle ?? '')
  const [errores, setErrores] = useState<ErroresEvolucion>({})
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const { ejecutando: enviando, ejecutar } = useBloqueoAccion()

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (enviando) return
    setErrorServidor(null)

    const fechaModificada = !esEdicion || fecha !== fechaInicial
    const validacion = validarEvolucion({
      fecha,
      detalle,
      validarFecha: fechaModificada,
      fechaIngresoIso,
    })
    if (fechaInvalida) delete validacion.fecha
    setErrores(validacion)
    if (Object.keys(validacion).length > 0 || fechaInvalida) {
      if (fechaInvalida) document.getElementById('evolucion-fecha')?.focus()
      return
    }

    try {
      await ejecutar(
        () =>
          onSubmit({
            detalle: detalle.trim(),
            fecha: fechaModificada && fecha ? inputLocalAIsoUtc(fecha) : null,
          }),
        'en-exito',
      )
    } catch (err: unknown) {
      setErrorServidor(mensajeDeError(err))
    }
  }

  return (
    <form noValidate onSubmit={enviar} className="grid gap-5" aria-busy={enviando}>
      {errorServidor && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errorServidor}
        </div>
      )}

      <FieldGroup className="gap-4">
        <Field data-invalid={errores.fecha || fechaInvalida ? true : undefined}>
          <FieldLabel htmlFor="evolucion-fecha">
            Fecha y hora de evolución <span className="text-destructive">*</span>
          </FieldLabel>
          <DateTimePicker
            id="evolucion-fecha"
            required
            min={fechaIngresoIso ? isoAInputLocal(fechaIngresoIso) : undefined}
            maxAhora
            className="h-10 sm:max-w-xs"
            value={fecha}
            onChange={(val) => {
              setFecha(val)
              if (errores.fecha) setErrores((prev) => ({ ...prev, fecha: undefined }))
            }}
            onInvalidoChange={setFechaInvalida}
            aria-invalid={errores.fecha || fechaInvalida ? true : undefined}
          />
          {errores.fecha && <FieldError>{errores.fecha}</FieldError>}
        </Field>

        <Field data-invalid={errores.detalle ? true : undefined}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FieldLabel htmlFor="evolucion-detalle">
              Detalle de la evolución <span className="text-destructive">*</span>
            </FieldLabel>
            {!esEdicion && ultimaEvolucionDetalle && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 gap-1.5 px-2 text-sm font-semibold text-primary hover:bg-primary/10 hover:text-primary"
                onClick={() => {
                  setDetalle(ultimaEvolucionDetalle)
                  if (errores.detalle) {
                    setErrores((prev) => ({ ...prev, detalle: undefined }))
                  }
                }}
              >
                <CopyIcon className="size-3.5" />
                <span>Copiar última evolución</span>
              </Button>
            )}
          </div>
          <Textarea
            id="evolucion-detalle"
            rows={7}
            value={detalle}
            onChange={(e) => {
              setDetalle(e.target.value)
              if (errores.detalle) setErrores((prev) => ({ ...prev, detalle: undefined }))
            }}
            aria-invalid={errores.detalle ? true : undefined}
            autoFocus
          />
          {errores.detalle && <FieldError>{errores.detalle}</FieldError>}
        </Field>
      </FieldGroup>

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" size="lg" className="h-10 px-4" disabled={enviando}>
            Cancelar
          </Button>
        </DialogClose>
        <Button type="submit" variant="brand" size="lg" className="h-10 px-4" disabled={enviando}>
          {enviando
            ? 'Guardando…'
            : esEdicion
              ? 'Guardar cambios'
              : 'Registrar evolución'}
        </Button>
      </DialogFooter>
    </form>
  )
}
