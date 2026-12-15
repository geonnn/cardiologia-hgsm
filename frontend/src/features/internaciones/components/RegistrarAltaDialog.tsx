import { useState, type FormEvent } from 'react'
import { InfoIcon } from 'lucide-react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useBloqueoAccion } from '@/hooks/useBloqueoAccion'
import { mensajeDeError } from '@/lib/api'
import { ahoraInputLocal, inputLocalAIsoUtc, isoAInputLocal } from '@/lib/fechas'
import type { CondicionAlta, RegistrarAltaPayload } from '../api/internacionesApi'
import { CONDICIONES_ALTA } from '../constants'
import { validarRegistrarAlta, type ErroresRegistrarAlta } from '../validaciones'

interface RegistrarAltaDialogProps {
  open: boolean
  pacienteNombre: string
  camaDescripcion: string
  /** Cama que la internación tiene bloqueada por aislamiento, si hay (ej. "UCO #5"). */
  camaAislamientoDescripcion?: string
  fechaIngresoIso?: string
  onOpenChange: (open: boolean) => void
  onConfirmar: (payload: RegistrarAltaPayload) => Promise<unknown>
}

/** Modal de cierre de internación y alta hospitalaria (HU-22 / RF-50). */
export function RegistrarAltaDialog({
  open,
  pacienteNombre,
  camaDescripcion,
  camaAislamientoDescripcion,
  fechaIngresoIso,
  onOpenChange,
  onConfirmar,
}: RegistrarAltaDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold text-primary">
            Registrar fin de internación
          </DialogTitle>
          <DialogDescription>
            Confirmá la condición y fecha de egreso de{' '}
            <strong className="text-foreground">{pacienteNombre}</strong>.
          </DialogDescription>
        </DialogHeader>

        <RegistrarAltaForm
          camaDescripcion={camaDescripcion}
          camaAislamientoDescripcion={camaAislamientoDescripcion}
          fechaIngresoIso={fechaIngresoIso}
          onSubmit={async (payload) => {
            await onConfirmar(payload)
            onOpenChange(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function RegistrarAltaForm({
  camaDescripcion,
  camaAislamientoDescripcion,
  fechaIngresoIso,
  onSubmit,
}: {
  camaDescripcion: string
  camaAislamientoDescripcion?: string
  fechaIngresoIso?: string
  onSubmit: (payload: RegistrarAltaPayload) => Promise<void>
}) {
  const [condicionAlta, setCondicionAlta] = useState<CondicionAlta>('AltaHospitalaria')
  const [fechaFin, setFechaFin] = useState(ahoraInputLocal)
  const [fechaInvalida, setFechaInvalida] = useState(false)
  const [errores, setErrores] = useState<ErroresRegistrarAlta>({})
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const { ejecutando: enviando, ejecutar } = useBloqueoAccion()

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (enviando) return
    setErrorServidor(null)

    const validacion = validarRegistrarAlta({
      condicionAlta,
      fechaFin,
      fechaIngresoIso,
    })
    if (fechaInvalida) delete validacion.fechaFin
    setErrores(validacion)
    if (Object.keys(validacion).length > 0 || fechaInvalida) {
      if (fechaInvalida && !validacion.condicionAlta) {
        document.getElementById('alta-fecha')?.focus()
      }
      return
    }

    try {
      await ejecutar(
        () =>
          onSubmit({
            condicionAlta,
            fechaFin: inputLocalAIsoUtc(fechaFin),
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
        <Field data-invalid={errores.condicionAlta ? true : undefined}>
          <FieldLabel htmlFor="alta-condicion">
            Condición de alta <span className="text-destructive">*</span>
          </FieldLabel>
          <Select
            value={condicionAlta}
            onValueChange={(v) => setCondicionAlta(v as CondicionAlta)}
          >
            <SelectTrigger
              id="alta-condicion"
              aria-invalid={errores.condicionAlta ? true : undefined}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CONDICIONES_ALTA.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errores.condicionAlta && <FieldError>{errores.condicionAlta}</FieldError>}
        </Field>

        <Field data-invalid={errores.fechaFin || fechaInvalida ? true : undefined}>
          <FieldLabel htmlFor="alta-fecha">
            Fecha y hora de egreso <span className="text-destructive">*</span>
          </FieldLabel>
          <DateTimePicker
            id="alta-fecha"
            required
            min={fechaIngresoIso ? isoAInputLocal(fechaIngresoIso) : undefined}
            maxAhora
            className="h-10"
            value={fechaFin}
            onChange={(val) => {
              setFechaFin(val)
              if (errores.fechaFin) setErrores((prev) => ({ ...prev, fechaFin: undefined }))
            }}
            onInvalidoChange={setFechaInvalida}
            aria-invalid={errores.fechaFin || fechaInvalida ? true : undefined}
          />
          {errores.fechaFin && <FieldError>{errores.fechaFin}</FieldError>}
        </Field>
      </FieldGroup>

      <div className="flex items-start gap-2.5 rounded-lg border border-primary/20 bg-primary/5 px-3.5 py-2.5 text-sm text-primary">
        <InfoIcon className="mt-0.5 size-4 shrink-0" />
        <span>
          Al confirmar el egreso, la cama <strong>{camaDescripcion}</strong>
          {camaAislamientoDescripcion && (
            <>
              {' '}y la cama bloqueada por aislamiento <strong>{camaAislamientoDescripcion}</strong>
            </>
          )}{' '}
          {camaAislamientoDescripcion ? 'pasarán' : 'pasará'} automáticamente a estado{' '}
          <strong>Disponible</strong> y la internación quedará cerrada.
        </span>
      </div>

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" size="lg" className="h-10 px-4" disabled={enviando}>
            Cancelar
          </Button>
        </DialogClose>
        <Button type="submit" variant="brand" size="lg" className="h-10 px-4" disabled={enviando}>
          {enviando ? 'Registrando egreso…' : 'Confirmar egreso'}
        </Button>
      </DialogFooter>
    </form>
  )
}
