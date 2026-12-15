/** Igual que `Usuario` en el dominio del backend. */
export const MAX_LONGITUD_NOMBRE = 50
export const MAX_LONGITUD_APELLIDO = 50
export const MIN_LONGITUD_PASSWORD = 6
export const MAX_LONGITUD_PASSWORD = 12
import { MENSAJE_NOMBRE_INVALIDO, REGEX_NOMBRE_PERSONA } from '@/lib/validaciones'

/** Formato usuario@dominio.ext (sin espacios). */
const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Reglas de contraseña de RF-02 / RF-06 / RF-07, para mostrarlas en vivo mientras se escribe. */
export const REQUISITOS_PASSWORD: ReadonlyArray<{ id: string; texto: string; cumple: (password: string) => boolean }> = [
  {
    id: 'longitud',
    texto: `Entre ${MIN_LONGITUD_PASSWORD} y ${MAX_LONGITUD_PASSWORD} caracteres`,
    cumple: (p) => p.length >= MIN_LONGITUD_PASSWORD && p.length <= MAX_LONGITUD_PASSWORD,
  },
  { id: 'minuscula', texto: 'Al menos una letra minúscula', cumple: (p) => /\p{Ll}/u.test(p) },
  { id: 'numero', texto: 'Al menos un número', cumple: (p) => /\d/.test(p) },
]

export function validarPassword(password: string): string | undefined {
  if (!password) return 'Ingresá la contraseña.'
  if (password.length < MIN_LONGITUD_PASSWORD) return `La contraseña debe tener al menos ${MIN_LONGITUD_PASSWORD} caracteres.`
  if (password.length > MAX_LONGITUD_PASSWORD) return `La contraseña no puede superar los ${MAX_LONGITUD_PASSWORD} caracteres.`
  if (!REQUISITOS_PASSWORD[1].cumple(password)) return 'La contraseña debe tener al menos una letra minúscula.'
  if (!REQUISITOS_PASSWORD[2].cumple(password)) return 'La contraseña debe tener al menos un número.'
  return undefined
}

export interface DatosPersonalesUsuario {
  nombre: string
  apellido: string
}

export type ErroresDatosPersonales = Partial<Record<keyof DatosPersonalesUsuario, string>>

/** RF-02 / RF-05: nombre y apellido obligatorios, largo máximo y formato de persona. */
export function validarDatosPersonales(datos: DatosPersonalesUsuario): ErroresDatosPersonales {
  const errores: ErroresDatosPersonales = {}
  const nombre = datos.nombre.trim()
  const apellido = datos.apellido.trim()

  if (!nombre) errores.nombre = 'Ingresá el nombre.'
  else if (nombre.length > MAX_LONGITUD_NOMBRE)
    errores.nombre = `El nombre no puede superar los ${MAX_LONGITUD_NOMBRE} caracteres.`
  else if (!REGEX_NOMBRE_PERSONA.test(nombre)) errores.nombre = MENSAJE_NOMBRE_INVALIDO

  if (!apellido) errores.apellido = 'Ingresá el apellido.'
  else if (apellido.length > MAX_LONGITUD_APELLIDO)
    errores.apellido = `El apellido no puede superar los ${MAX_LONGITUD_APELLIDO} caracteres.`
  else if (!REGEX_NOMBRE_PERSONA.test(apellido)) errores.apellido = MENSAJE_NOMBRE_INVALIDO

  return errores
}

export interface DatosNuevoUsuario {
  nombre: string
  apellido: string
  email: string
  password: string
  rol: string
}

export type ErroresNuevoUsuario = Partial<Record<keyof DatosNuevoUsuario, string>>

/** RF-02: todos los campos obligatorios, largos máximos, formato de correo y reglas de contraseña. */
export function validarNuevoUsuario(datos: DatosNuevoUsuario): ErroresNuevoUsuario {
  const errores: ErroresNuevoUsuario = validarDatosPersonales(datos)
  const email = datos.email.trim()

  if (!email) errores.email = 'Ingresá el correo electrónico.'
  else if (!FORMATO_EMAIL.test(email)) errores.email = 'Ingresá un correo válido, por ejemplo usuario@dominio.com.'

  const errorPassword = validarPassword(datos.password)
  if (errorPassword) errores.password = errorPassword

  if (!datos.rol) errores.rol = 'Elegí un rol.'

  return errores
}

export interface DatosCambioPassword {
  nueva: string
  confirmacion: string
}

export type ErroresCambioPassword = Partial<Record<keyof DatosCambioPassword, string>>

/** RF-07: contraseña nueva válida y reiteración idéntica. */
export function validarCambioPassword({ nueva, confirmacion }: DatosCambioPassword): ErroresCambioPassword {
  const errores: ErroresCambioPassword = {}
  const errorNueva = validarPassword(nueva)
  if (errorNueva) errores.nueva = errorNueva
  if (!confirmacion) errores.confirmacion = 'Repetí la contraseña nueva.'
  else if (confirmacion !== nueva) errores.confirmacion = 'Las contraseñas no coinciden.'
  return errores
}

export interface DatosCambioMiPassword extends DatosCambioPassword {
  actual: string
}

export type ErroresCambioMiPassword = Partial<Record<keyof DatosCambioMiPassword, string>>

/** RF-06: contraseña actual requerida, nueva válida y reiteración idéntica. */
export function validarCambioMiPassword({
  actual,
  nueva,
  confirmacion,
}: DatosCambioMiPassword): ErroresCambioMiPassword {
  const errores: ErroresCambioMiPassword = validarCambioPassword({ nueva, confirmacion })
  if (!actual.trim()) errores.actual = 'Ingresá tu contraseña actual.'
  return errores
}

export const tieneErrores = (errores: object) => Object.keys(errores).length > 0
