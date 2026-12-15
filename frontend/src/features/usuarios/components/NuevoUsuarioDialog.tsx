import { useState, type ComponentProps, type FormEvent } from 'react'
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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useBloqueoAccion } from '@/hooks/useBloqueoAccion'
import { ROL_USUARIO } from '@/lib/sesion'
import { erroresPorCampo } from '../erroresApi'
import {
  MAX_LONGITUD_APELLIDO,
  MAX_LONGITUD_NOMBRE,
  MAX_LONGITUD_PASSWORD,
  tieneErrores,
  validarNuevoUsuario,
  type DatosNuevoUsuario,
  type ErroresNuevoUsuario,
} from '../validaciones'
import { RequisitosPassword } from './RequisitosPassword'

/** Códigos de error de la API → campo del formulario. */
const CAMPOS_API: ReadonlyArray<{ campo: keyof DatosNuevoUsuario; patron: RegExp }> = [
  { campo: 'email', patron: /Email|UserName/i },
  { campo: 'password', patron: /Password/i },
  { campo: 'apellido', patron: /Apellido/i },
  { campo: 'nombre', patron: /Nombre/i },
  { campo: 'rol', patron: /Rol/i },
]

interface NuevoUsuarioDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Roles registrados en el sistema (GET api/usuarios/roles). */
  roles: ReadonlyArray<string>
  /** Crea el usuario. Si rechaza, el error se muestra en el formulario y el modal sigue abierto. */
  onCrear: (datos: DatosNuevoUsuario) => Promise<unknown>
}

/** RF-02 — Alta de usuario. */
export function NuevoUsuarioDialog({ open, onOpenChange, roles, onCrear }: NuevoUsuarioDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold text-primary">Nuevo usuario</DialogTitle>
          <DialogDescription>La fecha de carga se registra automáticamente.</DialogDescription>
        </DialogHeader>
        {/* Radix desmonta el contenido al cerrar: el formulario arranca vacío cada vez */}
        <NuevoUsuarioForm roles={roles} onCrear={onCrear} />
      </DialogContent>
    </Dialog>
  )
}

function NuevoUsuarioForm({ roles, onCrear }: Pick<NuevoUsuarioDialogProps, 'roles' | 'onCrear'>) {
  const [datos, setDatos] = useState<DatosNuevoUsuario>({
    nombre: '',
    apellido: '',
    email: '',
    password: '',
    rol: '',
  })
  const [intentoEnviar, setIntentoEnviar] = useState(false)
  const { ejecutando: enviando, ejecutar } = useBloqueoAccion()
  const [erroresServidor, setErroresServidor] = useState<ErroresNuevoUsuario>({})
  const [errorGeneral, setErrorGeneral] = useState<string>()

  // Si todavía no se eligió rol, se propone 'Usuario' (los roles pueden llegar después de abrir el modal)
  const datosAEnviar: DatosNuevoUsuario = { ...datos, rol: datos.rol || (roles.includes(ROL_USUARIO) ? ROL_USUARIO : '') }
  const erroresCliente = intentoEnviar ? validarNuevoUsuario(datosAEnviar) : {}
  const error = (campo: keyof DatosNuevoUsuario) => erroresCliente[campo] ?? erroresServidor[campo]

  const cambiar = (campo: keyof DatosNuevoUsuario, valor: string) => {
    setDatos((d) => ({ ...d, [campo]: valor }))
    setErroresServidor((e) => ({ ...e, [campo]: undefined }))
    setErrorGeneral(undefined)
  }

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (enviando) return
    setIntentoEnviar(true)
    setErroresServidor({})
    setErrorGeneral(undefined)

    const errores = validarNuevoUsuario(datosAEnviar)
    if (tieneErrores(errores)) {
      enfocarPrimerError(errores)
      return
    }

    try {
      await ejecutar(() => onCrear(datosAEnviar), 'en-exito')
    } catch (err) {
      const { porCampo, general } = erroresPorCampo(err, CAMPOS_API)
      setErroresServidor(porCampo)
      setErrorGeneral(general)
      enfocarPrimerError(porCampo)
    }
  }

  return (
    <form noValidate onSubmit={enviar} className="grid gap-4 sm:gap-6" aria-busy={enviando}>
      <FieldGroup className="gap-3 sm:gap-4">
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          <CampoTexto
            id="nuevo-usuario-nombre"
            label="Nombre"
            value={datos.nombre}
            onChange={(v) => cambiar('nombre', v)}
            error={error('nombre')}
            maxLength={MAX_LONGITUD_NOMBRE}
            autoComplete="off"
            autoFocus
          />
          <CampoTexto
            id="nuevo-usuario-apellido"
            label="Apellido"
            value={datos.apellido}
            onChange={(v) => cambiar('apellido', v)}
            error={error('apellido')}
            maxLength={MAX_LONGITUD_APELLIDO}
            autoComplete="off"
          />
        </div>

        <CampoTexto
          id="nuevo-usuario-email"
          label="Correo electrónico"
          type="email"
          inputMode="email"
          placeholder="usuario@dominio.com"
          value={datos.email}
          onChange={(v) => cambiar('email', v)}
          error={error('email')}
          autoComplete="off"
          ayuda="Debe ser único: no puede estar registrado en otro usuario."
        />

        <Field data-invalid={error('password') ? true : undefined}>
          <FieldLabel htmlFor="nuevo-usuario-password">
            Contraseña inicial <Obligatorio />
          </FieldLabel>
          <PasswordInput
            id="nuevo-usuario-password"
            required
            autoComplete="new-password"
            maxLength={MAX_LONGITUD_PASSWORD}
            groupClassName="h-10 sm:h-11"
            className="text-base"
            value={datos.password}
            onChange={(e) => cambiar('password', e.target.value)}
            aria-invalid={error('password') ? true : undefined}
            aria-describedby="nuevo-usuario-password-requisitos"
          />
          {/* Validación en tiempo real de longitud y complejidad */}
          <RequisitosPassword id="nuevo-usuario-password-requisitos" password={datos.password} />
          {error('password') && <FieldError>{error('password')}</FieldError>}
        </Field>

        <Field data-invalid={error('rol') ? true : undefined}>
          <FieldLabel htmlFor="nuevo-usuario-rol">
            Rol <Obligatorio />
          </FieldLabel>
          <Select value={datosAEnviar.rol} onValueChange={(v) => cambiar('rol', v)}>
            <SelectTrigger id="nuevo-usuario-rol" className="h-10 text-base sm:h-11" aria-invalid={error('rol') ? true : undefined}>
              <SelectValue placeholder={roles.length ? 'Elegí un rol' : 'Cargando roles…'} />
            </SelectTrigger>
            <SelectContent>
              {roles.map((rol) => (
                <SelectItem key={rol} value={rol}>
                  {rol}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {error('rol') ? (
            <FieldError>{error('rol')}</FieldError>
          ) : (
            <FieldDescription>El administrador sólo gestiona usuarios; el resto del personal usa el sistema.</FieldDescription>
          )}
        </Field>

        {errorGeneral && <FieldError>{errorGeneral}</FieldError>}
      </FieldGroup>

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" size="lg" className="h-10 px-4 sm:h-11" disabled={enviando}>
            Cancelar
          </Button>
        </DialogClose>
        <Button type="submit" variant="brand" size="lg" className="h-10 px-4 sm:h-11" disabled={enviando}>
          {enviando ? 'Creando…' : 'Crear usuario'}
        </Button>
      </DialogFooter>
    </form>
  )
}

const ORDEN_CAMPOS: ReadonlyArray<keyof DatosNuevoUsuario> = ['nombre', 'apellido', 'email', 'password', 'rol']

function enfocarPrimerError(errores: ErroresNuevoUsuario) {
  const campo = ORDEN_CAMPOS.find((c) => errores[c])
  if (campo) document.getElementById(`nuevo-usuario-${campo}`)?.focus()
}

function Obligatorio() {
  return (
    <span className="text-destructive" aria-hidden="true">
      *
    </span>
  )
}

interface CampoTextoProps extends Omit<ComponentProps<typeof Input>, 'onChange' | 'value'> {
  id: string
  label: string
  value: string
  onChange: (valor: string) => void
  error?: string
  ayuda?: string
}

function CampoTexto({ id, label, value, onChange, error, ayuda, ...props }: CampoTextoProps) {
  const descripcionId = error ? `${id}-error` : ayuda ? `${id}-ayuda` : undefined
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>
        {label} <Obligatorio />
      </FieldLabel>
      <Input
        id={id}
        required
        className="h-10 text-base sm:h-11"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={descripcionId}
        {...props}
      />
      {error ? (
        <FieldError id={`${id}-error`}>{error}</FieldError>
      ) : (
        ayuda && <FieldDescription id={`${id}-ayuda`}>{ayuda}</FieldDescription>
      )}
    </Field>
  )
}
