import { useState, type FormEvent } from 'react'
import { PasswordInput } from '@/components/form/PasswordInput'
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
import { useBloqueoAccion } from '@/hooks/useBloqueoAccion'
import type { Usuario } from '../api/usuariosApi'
import { erroresPorCampo } from '../erroresApi'
import {
  MAX_LONGITUD_PASSWORD,
  tieneErrores,
  validarCambioPassword,
  type DatosCambioPassword,
  type ErroresCambioPassword,
} from '../validaciones'
import { RequisitosPassword } from './RequisitosPassword'

const CAMPOS_API: ReadonlyArray<{ campo: keyof DatosCambioPassword; patron: RegExp }> = [
  { campo: 'confirmacion', patron: /NoCoinciden|Confirmacion/i },
  { campo: 'nueva', patron: /Password/i },
]

interface CambiarPasswordDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Se conserva mientras el modal se cierra, para que el texto no cambie durante la animación. */
  usuario?: Usuario
  /** Guarda la contraseña. Si rechaza, el error se muestra en el formulario y el modal sigue abierto. */
  onConfirmar: (usuario: Usuario, nueva: string, confirmacion: string) => Promise<unknown>
}

/** RF-07 — El administrador define una contraseña nueva para un usuario, sin conocer la anterior. */
export function CambiarPasswordDialog({ open, onOpenChange, usuario, onConfirmar }: CambiarPasswordDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold text-primary">Cambiar contraseña</DialogTitle>
          <DialogDescription className="break-words">
            {usuario && (
              <>
                Nueva contraseña para{' '}
                <strong className="text-foreground">
                  {usuario.nombre} {usuario.apellido}
                </strong>{' '}
                ({usuario.email}). No hace falta la contraseña anterior.
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        {usuario && <CambiarPasswordForm usuario={usuario} onConfirmar={onConfirmar} />}
      </DialogContent>
    </Dialog>
  )
}

function CambiarPasswordForm({ usuario, onConfirmar }: { usuario: Usuario } & Pick<CambiarPasswordDialogProps, 'onConfirmar'>) {
  const [datos, setDatos] = useState<DatosCambioPassword>({ nueva: '', confirmacion: '' })
  const [intentoEnviar, setIntentoEnviar] = useState(false)
  const { ejecutando: enviando, ejecutar } = useBloqueoAccion()
  const [erroresServidor, setErroresServidor] = useState<ErroresCambioPassword>({})
  const [errorGeneral, setErrorGeneral] = useState<string>()

  const erroresCliente = intentoEnviar ? validarCambioPassword(datos) : {}
  const error = (campo: keyof DatosCambioPassword) => erroresCliente[campo] ?? erroresServidor[campo]
  // La coincidencia se avisa en vivo apenas se empieza a repetir la contraseña
  const noCoinciden = datos.confirmacion.length > 0 && datos.confirmacion !== datos.nueva

  const cambiar = (campo: keyof DatosCambioPassword, valor: string) => {
    setDatos((d) => ({ ...d, [campo]: valor }))
    setErroresServidor({})
    setErrorGeneral(undefined)
  }

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (enviando) return
    setIntentoEnviar(true)
    setErroresServidor({})
    setErrorGeneral(undefined)

    const errores = validarCambioPassword(datos)
    if (tieneErrores(errores)) {
      document.getElementById(errores.nueva ? 'cambiar-password-nueva' : 'cambiar-password-confirmacion')?.focus()
      return
    }

    try {
      await ejecutar(() => onConfirmar(usuario, datos.nueva, datos.confirmacion), 'en-exito')
    } catch (err) {
      const { porCampo, general } = erroresPorCampo(err, CAMPOS_API)
      setErroresServidor(porCampo)
      setErrorGeneral(general)
    }
  }

  const errorConfirmacion = error('confirmacion') ?? (noCoinciden ? 'Las contraseñas no coinciden.' : undefined)

  return (
    <form noValidate onSubmit={enviar} className="grid gap-6" aria-busy={enviando}>
      {/* Campo oculto para que el gestor de contraseñas del navegador asocie la clave al usuario correcto */}
      <input type="text" name="username" autoComplete="username" value={usuario.email} readOnly hidden />
      <FieldGroup>
        <Field data-invalid={error('nueva') ? true : undefined}>
          <FieldLabel htmlFor="cambiar-password-nueva">
            Contraseña nueva <span className="text-destructive" aria-hidden="true">*</span>
          </FieldLabel>
          <PasswordInput
            id="cambiar-password-nueva"
            required
            autoFocus
            autoComplete="new-password"
            maxLength={MAX_LONGITUD_PASSWORD}
            value={datos.nueva}
            onChange={(e) => cambiar('nueva', e.target.value)}
            aria-invalid={error('nueva') ? true : undefined}
            aria-describedby="cambiar-password-requisitos"
          />
          <RequisitosPassword id="cambiar-password-requisitos" password={datos.nueva} />
          {error('nueva') && <FieldError>{error('nueva')}</FieldError>}
        </Field>

        <Field data-invalid={errorConfirmacion ? true : undefined}>
          <FieldLabel htmlFor="cambiar-password-confirmacion">
            Repetir contraseña nueva <span className="text-destructive" aria-hidden="true">*</span>
          </FieldLabel>
          <PasswordInput
            id="cambiar-password-confirmacion"
            required
            autoComplete="new-password"
            maxLength={MAX_LONGITUD_PASSWORD}
            value={datos.confirmacion}
            onChange={(e) => cambiar('confirmacion', e.target.value)}
            aria-invalid={errorConfirmacion ? true : undefined}
            aria-describedby={errorConfirmacion ? 'cambiar-password-confirmacion-error' : undefined}
          />
          {errorConfirmacion && <FieldError id="cambiar-password-confirmacion-error">{errorConfirmacion}</FieldError>}
        </Field>

        {errorGeneral && <FieldError>{errorGeneral}</FieldError>}
      </FieldGroup>

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" size="lg" className="h-11 px-4" disabled={enviando}>
            Cancelar
          </Button>
        </DialogClose>
        <Button type="submit" variant="brand" size="lg" className="h-11 px-4" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Guardar contraseña'}
        </Button>
      </DialogFooter>
    </form>
  )
}
