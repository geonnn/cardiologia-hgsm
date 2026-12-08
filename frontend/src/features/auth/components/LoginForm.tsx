import { useRef, useState, type FormEvent } from 'react'
import axios from 'axios'
import { PasswordInput } from '@/components/form/PasswordInput'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { codigosDeError, mensajeDeError } from '@/lib/api'
import type { Credenciales } from '../api/authApi'
import { validarCredenciales } from '../validaciones'

/**
 * Mensaje genérico para credenciales inválidas: no dice si el correo existe o si falló la contraseña
 * (mismo criterio que el backend, para no revelar qué cuentas existen).
 */
const MENSAJE_CREDENCIALES_INVALIDAS = 'El correo electrónico o la contraseña son incorrectos.'

/** Convierte el error del login en un mensaje seguro para mostrar. */
function mensajeDeErrorLogin(error: unknown): string {
  const codigos = codigosDeError(error)
  // Bloqueo temporal por intentos fallidos: el mensaje del backend no revela datos de la cuenta
  if (codigos.includes('Usuario.Bloqueado')) return mensajeDeError(error)
  if (codigos.includes('Usuario.CredencialesInvalidas')) return MENSAJE_CREDENCIALES_INVALIDAS
  // Validación del request (400) o 401 sin código: también se tratan como credenciales inválidas
  const status = axios.isAxiosError(error) ? error.response?.status : undefined
  if (status === 400 || status === 401) return MENSAJE_CREDENCIALES_INVALIDAS
  // Sin conexión, 5xx, etc.
  return mensajeDeError(error)
}

interface LoginFormProps {
  /** Inicia sesión en la API. Si rechaza, el error se muestra en el formulario. */
  onSubmit: (credenciales: Credenciales) => Promise<unknown>
}

/** Formulario de inicio de sesión (RF-03): correo y contraseña, ambos obligatorios. */
export function LoginForm({ onSubmit }: LoginFormProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // Los errores se muestran recién después del primer intento de envío, y luego se actualizan en vivo.
  const [intentoEnviar, setIntentoEnviar] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  const errores = intentoEnviar ? validarCredenciales({ email, password }) : {}

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (enviando) return
    setIntentoEnviar(true)
    setErrorServidor(null)

    const erroresActuales = validarCredenciales({ email, password })
    if (erroresActuales.email) return emailRef.current?.focus()
    if (erroresActuales.password) return passwordRef.current?.focus()

    setEnviando(true)
    try {
      await onSubmit({ email: email.trim(), password })
    } catch (error) {
      setErrorServidor(mensajeDeErrorLogin(error))
      // Se borra la contraseña para reintentar sin disparar el error de campo vacío encima del aviso del servidor
      setIntentoEnviar(false)
      setPassword('')
      passwordRef.current?.focus()
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form noValidate onSubmit={enviar} className="grid gap-6" aria-busy={enviando}>
      <FieldGroup>
        <Field data-invalid={errores.email ? true : undefined}>
          <FieldLabel htmlFor="login-email">
            Correo electrónico <span className="text-destructive" aria-hidden="true">*</span>
          </FieldLabel>
          <Input
            id="login-email"
            ref={emailRef}
            type="email"
            required
            autoFocus
            autoComplete="username"
            inputMode="email"
            placeholder="usuario@dominio.com"
            className="h-11 text-base"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              setErrorServidor(null)
            }}
            aria-invalid={errores.email ? true : undefined}
            aria-describedby={errores.email ? 'login-email-error' : undefined}
          />
          {errores.email && <FieldError id="login-email-error">{errores.email}</FieldError>}
        </Field>

        <Field data-invalid={errores.password ? true : undefined}>
          <FieldLabel htmlFor="login-password">
            Contraseña <span className="text-destructive" aria-hidden="true">*</span>
          </FieldLabel>
          <PasswordInput
            id="login-password"
            ref={passwordRef}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              setErrorServidor(null)
            }}
            aria-invalid={errores.password ? true : undefined}
            aria-describedby={errores.password ? 'login-password-error' : undefined}
          />
          {errores.password && <FieldError id="login-password-error">{errores.password}</FieldError>}
        </Field>

        {errorServidor && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm font-medium text-destructive"
          >
            {errorServidor}
          </div>
        )}
      </FieldGroup>

      <Button type="submit" variant="brand" size="lg" className="h-11 w-full text-base font-semibold" disabled={enviando}>
        {enviando ? 'Ingresando…' : 'Ingresar'}
      </Button>
    </form>
  )
}
