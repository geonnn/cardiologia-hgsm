import { useState, type FormEvent } from 'react'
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
import type { CrearEvolucionRequest } from '../api/internacionesApi'
import { validarNuevaEvolucion, type ErroresNuevaEvolucion } from '../validaciones'

interface NuevaEvolucionDialogProps {
  open: boolean
  fechaIngresoIso?: string
  onOpenChange: (open: boolean) => void
  onGuardar: (payload: CrearEvolucionRequest) => Promise<unknown>
}

/** Modal de registro de nota de evolución clínica para una internación activa (HU-23 / RF-38). */
export function NuevaEvolucionDialog({
  open,
  fechaIngresoIso,
  onOpenChange,
  onGuardar,
}: NuevaEvolucionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold text-primary">
            Nueva nota de evolución
          </DialogTitle>
          <DialogDescription>
            Documentá la evolución de la internación.
          </DialogDescription>
        </DialogHeader>

        <NuevaEvolucionForm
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

function NuevaEvolucionForm({
  fechaIngresoIso,
  onSubmit,
}: {
  fechaIngresoIso?: string
  onSubmit: (payload: CrearEvolucionRequest) => Promise<void>
}) {
  const [ahoraStr] = useState(ahoraInputLocal)
  const [fecha, setFecha] = useState(ahoraStr)
  const [detalle, setDetalle] = useState('')
  const [errores, setErrores] = useState<ErroresNuevaEvolucion>({})
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const { ejecutando: enviando, ejecutar } = useBloqueoAccion()

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (enviando) return
    setErrorServidor(null)

    const validacion = validarNuevaEvolucion({ fecha, detalle, fechaIngresoIso })
    setErrores(validacion)
    if (Object.keys(validacion).length > 0) return

    try {
      await ejecutar(
        () =>
          onSubmit({
            fecha: inputLocalAIsoUtc(fecha),
            detalle: detalle.trim(),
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
        <Field data-invalid={errores.fecha ? true : undefined}>
          <FieldLabel htmlFor="evolucion-fecha">
            Fecha y hora de evolución <span className="text-destructive">*</span>
          </FieldLabel>
          <DateTimePicker
            id="evolucion-fecha"
            required
            min={fechaIngresoIso ? isoAInputLocal(fechaIngresoIso) : undefined}
            max={ahoraStr}
            className="h-10 sm:max-w-xs"
            value={fecha}
            onChange={(val) => {
              setFecha(val)
              if (errores.fecha) setErrores((prev) => ({ ...prev, fecha: undefined }))
            }}
            aria-invalid={errores.fecha ? true : undefined}
          />
          {errores.fecha && <FieldError>{errores.fecha}</FieldError>}
        </Field>

        <Field data-invalid={errores.detalle ? true : undefined}>
          <FieldLabel htmlFor="evolucion-detalle">
            Detalle de la evolución <span className="text-destructive">*</span>
          </FieldLabel>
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
          {enviando ? 'Guardando…' : 'Registrar evolución'}
        </Button>
      </DialogFooter>
    </form>
  )
}
