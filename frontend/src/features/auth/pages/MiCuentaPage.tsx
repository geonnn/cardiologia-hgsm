import { useEffect, useState, type FormEvent } from 'react'
import { KeyRoundIcon, UserIcon } from 'lucide-react'
import { toast } from 'sonner'
import { PasswordInput } from '@/components/form/PasswordInput'
import { PageTitle } from '@/components/layout'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RequisitosPassword } from '@/features/usuarios/components/RequisitosPassword'
import { erroresPorCampo } from '@/features/usuarios/erroresApi'
import {
  MAX_LONGITUD_APELLIDO,
  MAX_LONGITUD_NOMBRE,
  MAX_LONGITUD_PASSWORD,
  tieneErrores,
  validarCambioMiPassword,
  validarDatosPersonales,
  type DatosCambioMiPassword,
  type DatosPersonalesUsuario,
  type ErroresCambioMiPassword,
  type ErroresDatosPersonales,
} from '@/features/usuarios/validaciones'
import { useApiQuery } from '@/hooks/useApiQuery'
import { useBloqueoAccion } from '@/hooks/useBloqueoAccion'
import {
  actualizarUsuarioSesion,
  esAdministrador,
  obtenerSesion,
  useSesion,
  type UsuarioActual,
} from '@/lib/sesion'
import { cn } from '@/lib/utils'
import {
  cambiarMiPassword,
  modificarMisDatos,
  obtenerUsuarioActualRequest,
} from '../api/authApi'

const CAMPOS_DATOS_API: ReadonlyArray<{ campo: keyof DatosPersonalesUsuario; patron: RegExp }> = [
  { campo: 'nombre', patron: /Nombre/i },
  { campo: 'apellido', patron: /Apellido/i },
]

const CAMPOS_PASSWORD_API: ReadonlyArray<{ campo: keyof DatosCambioMiPassword; patron: RegExp }> = [
  { campo: 'actual', patron: /PasswordActual/i },
  { campo: 'confirmacion', patron: /NoCoinciden|Confirmacion/i },
  { campo: 'nueva', patron: /Password/i },
]

const PASSWORD_VACIA: DatosCambioMiPassword = { actual: '', nueva: '', confirmacion: '' }

/** Vista de perfil propio: consulta de cuenta, edición de nombre/apellido (RF-05) y cambio de contraseña (RF-06). */
export function MiCuentaPage() {
  const sesion = useSesion()
  const usuario = sesion?.usuario

  const meQuery = useApiQuery<UsuarioActual>(obtenerUsuarioActualRequest(), {
    enabled: Boolean(sesion),
  })

  useEffect(() => {
    const servidor = meQuery.data
    const local = obtenerSesion()?.usuario
    if (!servidor || !local) return
    const cambio =
      servidor.nombre !== local.nombre ||
      servidor.apellido !== local.apellido ||
      servidor.email !== local.email ||
      servidor.roles.join(',') !== local.roles.join(',')
    if (cambio) {
      actualizarUsuarioSesion(servidor)
    }
  }, [meQuery.data])

  if (!usuario) return null

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-5">
      <PageTitle>Mi cuenta</PageTitle>

      <div className="grid grid-cols-1 items-start gap-5 @[780px]/main:grid-cols-2">
        <DatosPersonalesCard usuario={usuario} />
        <CambiarMiPasswordCard email={usuario.email} />
      </div>
    </div>
  )
}

function DatosPersonalesCard({ usuario }: { usuario: UsuarioActual }) {
  const [borrador, setBorrador] = useState<DatosPersonalesUsuario | null>(null)
  const [intentoEnviar, setIntentoEnviar] = useState(false)
  const [erroresServidor, setErroresServidor] = useState<ErroresDatosPersonales>({})
  const [errorGeneral, setErrorGeneral] = useState<string>()
  const { ejecutando: enviando, ejecutar } = useBloqueoAccion()

  const datos: DatosPersonalesUsuario = borrador ?? {
    nombre: usuario.nombre,
    apellido: usuario.apellido,
  }
  const hayCambios =
    datos.nombre.trim() !== usuario.nombre || datos.apellido.trim() !== usuario.apellido

  const erroresCliente = intentoEnviar ? validarDatosPersonales(datos) : {}
  const error = (campo: keyof DatosPersonalesUsuario) =>
    erroresCliente[campo] ?? erroresServidor[campo]

  const cambiar = (campo: keyof DatosPersonalesUsuario, valor: string) => {
    setBorrador({ ...datos, [campo]: valor })
    setErroresServidor({})
    setErrorGeneral(undefined)
  }

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (enviando || !hayCambios) return
    setIntentoEnviar(true)
    setErroresServidor({})
    setErrorGeneral(undefined)

    const errores = validarDatosPersonales(datos)
    if (tieneErrores(errores)) {
      document.getElementById(errores.nombre ? 'mi-cuenta-nombre' : 'mi-cuenta-apellido')?.focus()
      return
    }

    try {
      await ejecutar(async () => {
        await modificarMisDatos(datos)
        setBorrador(null)
        setIntentoEnviar(false)
        toast.success('Datos actualizados correctamente')
      })
    } catch (err) {
      const { porCampo, general } = erroresPorCampo(err, CAMPOS_DATOS_API)
      setErroresServidor(porCampo)
      setErrorGeneral(general)
    }
  }

  const admin = esAdministrador(usuario)

  return (
    <Card className="gap-5 py-5">
      <CardHeader className="flex flex-row items-start justify-between gap-3 border-b pb-4">
        <div className="flex min-w-0 flex-col gap-1">
          <CardTitle className="flex items-center gap-2 text-lg font-extrabold text-primary">
            <UserIcon className="size-4 shrink-0" />
            <span>Datos personales</span>
          </CardTitle>
          <CardDescription>
            Consultá los datos de tu cuenta y actualizá tu nombre o apellido.
          </CardDescription>
        </div>
        <Badge
          variant="secondary"
          className={cn(
            'shrink-0 text-sm font-semibold',
            admin ? 'bg-destructive/15 text-destructive' : 'bg-primary/10 text-primary',
          )}
        >
          {admin ? 'Administrador' : 'Usuario'}
        </Badge>
      </CardHeader>

      <CardContent>
        <form noValidate onSubmit={enviar} className="grid gap-5" aria-busy={enviando}>
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="mi-cuenta-email">Correo electrónico</FieldLabel>
              <Input
                id="mi-cuenta-email"
                type="email"
                value={usuario.email}
                disabled
                readOnly
                className="bg-muted/50 text-foreground disabled:opacity-80"
              />
              <FieldDescription>El correo electrónico no se puede modificar.</FieldDescription>
            </Field>

            <Field data-invalid={error('nombre') ? true : undefined}>
              <FieldLabel htmlFor="mi-cuenta-nombre">
                <span>
                  Nombre <span className="text-destructive" aria-hidden="true">*</span>
                </span>
              </FieldLabel>
              <Input
                id="mi-cuenta-nombre"
                required
                autoComplete="given-name"
                maxLength={MAX_LONGITUD_NOMBRE}
                value={datos.nombre}
                onChange={(e) => cambiar('nombre', e.target.value)}
                aria-invalid={error('nombre') ? true : undefined}
                aria-describedby={error('nombre') ? 'mi-cuenta-nombre-error' : undefined}
              />
              {error('nombre') && (
                <FieldError id="mi-cuenta-nombre-error">{error('nombre')}</FieldError>
              )}
            </Field>

            <Field data-invalid={error('apellido') ? true : undefined}>
              <FieldLabel htmlFor="mi-cuenta-apellido">
                <span>
                  Apellido <span className="text-destructive" aria-hidden="true">*</span>
                </span>
              </FieldLabel>
              <Input
                id="mi-cuenta-apellido"
                required
                autoComplete="family-name"
                maxLength={MAX_LONGITUD_APELLIDO}
                value={datos.apellido}
                onChange={(e) => cambiar('apellido', e.target.value)}
                aria-invalid={error('apellido') ? true : undefined}
                aria-describedby={error('apellido') ? 'mi-cuenta-apellido-error' : undefined}
              />
              {error('apellido') && (
                <FieldError id="mi-cuenta-apellido-error">{error('apellido')}</FieldError>
              )}
            </Field>

            {errorGeneral && <FieldError>{errorGeneral}</FieldError>}
          </FieldGroup>

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="brand"
              size="lg"
              className="h-10 px-5 font-semibold"
              disabled={enviando || !hayCambios}
            >
              {enviando ? 'Guardando…' : 'Guardar cambios'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

function CambiarMiPasswordCard({ email }: { email: string }) {
  const [datos, setDatos] = useState<DatosCambioMiPassword>(PASSWORD_VACIA)
  const [intentoEnviar, setIntentoEnviar] = useState(false)
  const [erroresServidor, setErroresServidor] = useState<ErroresCambioMiPassword>({})
  const [errorGeneral, setErrorGeneral] = useState<string>()
  const { ejecutando: enviando, ejecutar } = useBloqueoAccion()

  const erroresCliente = intentoEnviar ? validarCambioMiPassword(datos) : {}
  const error = (campo: keyof DatosCambioMiPassword) =>
    erroresCliente[campo] ?? erroresServidor[campo]
  const noCoinciden = datos.confirmacion.length > 0 && datos.confirmacion !== datos.nueva
  const errorConfirmacion =
    error('confirmacion') ?? (noCoinciden ? 'Las contraseñas no coinciden.' : undefined)

  const cambiar = (campo: keyof DatosCambioMiPassword, valor: string) => {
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

    const errores = validarCambioMiPassword(datos)
    if (tieneErrores(errores)) {
      const primerId = errores.actual
        ? 'mi-cuenta-password-actual'
        : errores.nueva
          ? 'mi-cuenta-password-nueva'
          : 'mi-cuenta-password-confirmacion'
      document.getElementById(primerId)?.focus()
      return
    }

    try {
      await ejecutar(async () => {
        await cambiarMiPassword({
          passwordActual: datos.actual,
          passwordNueva: datos.nueva,
          confirmacionPassword: datos.confirmacion,
        })
        setDatos(PASSWORD_VACIA)
        setIntentoEnviar(false)
        toast.success('Contraseña actualizada correctamente')
      })
    } catch (err) {
      const { porCampo, general } = erroresPorCampo(err, CAMPOS_PASSWORD_API)
      setErroresServidor(porCampo)
      setErrorGeneral(general)
    }
  }

  return (
    <Card className="gap-5 py-5">
      <CardHeader className="border-b pb-4">
        <CardTitle className="flex items-center gap-2 text-lg font-extrabold text-primary">
          <KeyRoundIcon className="size-4 shrink-0" />
          <span>Cambiar contraseña</span>
        </CardTitle>
        <CardDescription>
          Al cambiar tu contraseña se cerrará la sesión en otros dispositivos.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form noValidate onSubmit={enviar} className="grid gap-5" aria-busy={enviando}>
          <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />

          <FieldGroup className="gap-4">
            <Field data-invalid={error('actual') ? true : undefined}>
              <FieldLabel htmlFor="mi-cuenta-password-actual">
                <span>
                  Contraseña actual <span className="text-destructive" aria-hidden="true">*</span>
                </span>
              </FieldLabel>
              <PasswordInput
                id="mi-cuenta-password-actual"
                required
                autoComplete="current-password"
                value={datos.actual}
                onChange={(e) => cambiar('actual', e.target.value)}
                aria-invalid={error('actual') ? true : undefined}
                aria-describedby={error('actual') ? 'mi-cuenta-password-actual-error' : undefined}
              />
              {error('actual') && (
                <FieldError id="mi-cuenta-password-actual-error">{error('actual')}</FieldError>
              )}
            </Field>

            <Field data-invalid={error('nueva') ? true : undefined}>
              <FieldLabel htmlFor="mi-cuenta-password-nueva">
                <span>
                  Contraseña nueva <span className="text-destructive" aria-hidden="true">*</span>
                </span>
              </FieldLabel>
              <PasswordInput
                id="mi-cuenta-password-nueva"
                required
                autoComplete="new-password"
                maxLength={MAX_LONGITUD_PASSWORD}
                value={datos.nueva}
                onChange={(e) => cambiar('nueva', e.target.value)}
                aria-invalid={error('nueva') ? true : undefined}
                aria-describedby="mi-cuenta-password-requisitos"
              />
              <RequisitosPassword id="mi-cuenta-password-requisitos" password={datos.nueva} />
              {error('nueva') && <FieldError>{error('nueva')}</FieldError>}
            </Field>

            <Field data-invalid={errorConfirmacion ? true : undefined}>
              <FieldLabel htmlFor="mi-cuenta-password-confirmacion">
                <span>
                  Repetir contraseña nueva{' '}
                  <span className="text-destructive" aria-hidden="true">*</span>
                </span>
              </FieldLabel>
              <PasswordInput
                id="mi-cuenta-password-confirmacion"
                required
                autoComplete="new-password"
                maxLength={MAX_LONGITUD_PASSWORD}
                value={datos.confirmacion}
                onChange={(e) => cambiar('confirmacion', e.target.value)}
                aria-invalid={errorConfirmacion ? true : undefined}
                aria-describedby={
                  errorConfirmacion ? 'mi-cuenta-password-confirmacion-error' : undefined
                }
              />
              {errorConfirmacion && (
                <FieldError id="mi-cuenta-password-confirmacion-error">
                  {errorConfirmacion}
                </FieldError>
              )}
            </Field>

            {errorGeneral && <FieldError>{errorGeneral}</FieldError>}
          </FieldGroup>

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="brand"
              size="lg"
              className="h-10 px-5 font-semibold"
              disabled={enviando}
            >
              {enviando ? 'Guardando…' : 'Cambiar contraseña'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
