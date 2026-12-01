import type { Credenciales } from './api/authApi'

/** Formato usuario@dominio.ext (sin espacios). */
const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export type ErroresLogin = Partial<Record<keyof Credenciales, string>>

/** RF-03: correo con formato válido y contraseña; ambos obligatorios. */
export function validarCredenciales({ email, password }: Credenciales): ErroresLogin {
  const errores: ErroresLogin = {}
  const emailLimpio = email.trim()
  if (!emailLimpio) errores.email = 'Ingresá tu correo electrónico.'
  else if (!FORMATO_EMAIL.test(emailLimpio)) errores.email = 'Ingresá un correo válido, por ejemplo usuario@dominio.com.'
  if (!password) errores.password = 'Ingresá tu contraseña.'
  return errores
}
