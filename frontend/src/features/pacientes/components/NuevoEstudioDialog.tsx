import { useState, type FormEvent } from 'react'
import { DatePicker } from '@/components/form/DatePicker'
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
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useApiQuery } from '@/hooks/useApiQuery'
import { useBloqueoAccion } from '@/hooks/useBloqueoAccion'
import { mensajeDeError } from '@/lib/api'
import { hoyIso } from '@/lib/fechas'
import { listarTiposEstudioRequest, type TipoEstudio } from '../api/catalogosApi'
import type { CrearEstudioPayload } from '../api/pacientesApi'
import { MAX_LONGITUD_TITULO_ESTUDIO, validarEstudio, type ErroresEstudio } from '../validaciones'

interface NuevoEstudioDialogProps {
  open: boolean
  fechaNacimiento?: string
  onOpenChange: (open: boolean) => void
  onGuardar: (payload: CrearEstudioPayload) => Promise<unknown>
}

/** Modal de carga de estudio médico complementario (RF-35). */
export function NuevoEstudioDialog({
  open,
  fechaNacimiento,
  onOpenChange,
  onGuardar,
}: NuevoEstudioDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold text-primary">
            Agregar estudio médico
          </DialogTitle>
          <DialogDescription>
            Registrá el tipo, fecha e informe del estudio complementario realizado al paciente.
          </DialogDescription>
        </DialogHeader>

        <NuevoEstudioForm
          fechaNacimiento={fechaNacimiento}
          onSubmit={async (payload) => {
            await onGuardar(payload)
            onOpenChange(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function NuevoEstudioForm({
  fechaNacimiento,
  onSubmit,
}: {
  fechaNacimiento?: string
  onSubmit: (payload: CrearEstudioPayload) => Promise<void>
}) {
  const [hoyStr] = useState(hoyIso)
  const tiposQuery = useApiQuery<TipoEstudio[]>(listarTiposEstudioRequest())
  const tipos = tiposQuery.data ?? []

  const [tipoEstudioId, setTipoEstudioId] = useState<number | ''>('')
  const [titulo, setTitulo] = useState('')
  const [fecha, setFecha] = useState(hoyStr)
  const [descripcion, setDescripcion] = useState('')
  const [errores, setErrores] = useState<ErroresEstudio>({})
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const { ejecutando: enviando, ejecutar } = useBloqueoAccion()

  // Si aún no eligió manualmente, preseleccionar el primer tipo disponible sin usar effect
  const tipoEfectivo: number | '' = tipoEstudioId !== '' ? tipoEstudioId : (tipos[0]?.id ?? '')

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (enviando) return
    setErrorServidor(null)

    const validacion = validarEstudio({
      tipoEstudioId: tipoEfectivo,
      titulo,
      fecha,
      descripcion,
      fechaNacimiento,
    })
    setErrores(validacion)
    if (Object.keys(validacion).length > 0) return

    try {
      await ejecutar(
        () =>
          onSubmit({
            tipoEstudioId: Number(tipoEfectivo),
            titulo: titulo.trim(),
            fecha,
            descripcion: descripcion.trim(),
          }),
        'en-exito',
      )
    } catch (err: unknown) {
      setErrorServidor(mensajeDeError(err))
    }
  }

  return (
    <form noValidate onSubmit={enviar} className="grid gap-5" aria-busy={enviando}>
      {(errorServidor || tiposQuery.error) && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errorServidor ?? `No se pudieron cargar los tipos de estudio: ${tiposQuery.error}`}
        </div>
      )}

      <FieldGroup className="gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field data-invalid={errores.tipoEstudioId ? true : undefined}>
            <FieldLabel htmlFor="estudio-tipo">
              Tipo de estudio <span className="text-destructive">*</span>
            </FieldLabel>
            <Select
              value={String(tipoEfectivo)}
              disabled={tiposQuery.cargando || tipos.length === 0}
              onValueChange={(v) => setTipoEstudioId(v ? Number(v) : '')}
            >
              <SelectTrigger
                id="estudio-tipo"
                aria-invalid={errores.tipoEstudioId ? true : undefined}
              >
                <SelectValue
                  placeholder={
                    tiposQuery.cargando
                      ? 'Cargando tipos…'
                      : 'No hay tipos de estudio cargados'
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {tipos.map((t) => (
                  <SelectItem key={t.id} value={String(t.id)}>
                    {t.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errores.tipoEstudioId && <FieldError>{errores.tipoEstudioId}</FieldError>}
          </Field>

          <Field data-invalid={errores.fecha ? true : undefined}>
            <FieldLabel htmlFor="estudio-fecha">
              Fecha del estudio <span className="text-destructive">*</span>
            </FieldLabel>
            <DatePicker
              id="estudio-fecha"
              required
              min={fechaNacimiento}
              max={hoyStr}
              className="h-10"
              value={fecha}
              onChange={setFecha}
              aria-invalid={errores.fecha ? true : undefined}
            />
            {errores.fecha && <FieldError>{errores.fecha}</FieldError>}
          </Field>
        </div>

        <Field data-invalid={errores.titulo ? true : undefined}>
          <FieldLabel htmlFor="estudio-titulo">
            Título del estudio <span className="text-destructive">*</span>
          </FieldLabel>
          <Input
            id="estudio-titulo"
            maxLength={MAX_LONGITUD_TITULO_ESTUDIO}
            className="h-10"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            aria-invalid={errores.titulo ? true : undefined}
          />
          {errores.titulo && <FieldError>{errores.titulo}</FieldError>}
        </Field>

        <Field data-invalid={errores.descripcion ? true : undefined}>
          <FieldLabel htmlFor="estudio-descripcion">
            Descripción <span className="text-destructive">*</span>
          </FieldLabel>
          <Textarea
            id="estudio-descripcion"
            rows={4}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            aria-invalid={errores.descripcion ? true : undefined}
          />
          {errores.descripcion && <FieldError>{errores.descripcion}</FieldError>}
        </Field>
      </FieldGroup>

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
          disabled={enviando || tiposQuery.cargando || tipos.length === 0}
        >
          {enviando ? 'Guardando…' : 'Guardar estudio'}
        </Button>
      </DialogFooter>
    </form>
  )
}
