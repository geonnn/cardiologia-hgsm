// Acceso a AuthController (api/auth).
import type { AxiosRequestConfig } from 'axios'
import { api } from '@/lib/api'
import {
  actualizarSesion,
  actualizarUsuarioSesion,
  cerrarSesionLocal,
  guardarSesion,
  type Sesion,
} from '@/lib/sesion'

/** Body de POST api/auth/login (LoginRequest del backend). */
export interface Credenciales {
  email: string
  password: string
}

/** Body de PUT api/auth/me (ModificarMisDatosRequest del backend). */
export interface ModificarMisDatosPayload {
  nombre: string
  apellido: string
}

/** Body de PUT api/auth/me/password (CambiarMiPasswordRequest del backend). */
export interface CambiarMiPasswordPayload {
  passwordActual: string
  passwordNueva: string
  confirmacionPassword: string
}

/** GET api/auth/me — devuelve los datos del usuario autenticado. */
export const obtenerUsuarioActualRequest = (): AxiosRequestConfig => ({
  method: 'get',
  url: '/auth/me',
})

/**
 * RF-01 / RF-03 — POST api/auth/login. Guarda la sesión (JWT) en el navegador.
 * Si las credenciales son inválidas la API responde 401 (Usuario.CredencialesInvalidas);
 * tras varios intentos fallidos, 401 con Usuario.Bloqueado.
 */
export async function iniciarSesion(credenciales: Credenciales): Promise<Sesion> {
  const { data } = await api.post<Sesion>('/auth/login', credenciales)
  guardarSesion(data)
  return data
}

/**
 * RF-04 — POST api/auth/logout: invalida los tokens del usuario en todos los dispositivos.
 * La sesión local se borra aunque la API falle, para que el usuario siempre pueda salir.
 */
export async function cerrarSesion(): Promise<void> {
  try {
    await api.post('/auth/logout')
  } finally {
    cerrarSesionLocal(true)
  }
}

/** RF-05 — PUT api/auth/me: actualiza nombre y apellido propios y sincroniza la sesión local. */
export async function modificarMisDatos(payload: ModificarMisDatosPayload): Promise<void> {
  const body: ModificarMisDatosPayload = {
    nombre: payload.nombre.trim(),
    apellido: payload.apellido.trim(),
  }
  await api.put('/auth/me', body)
  actualizarUsuarioSesion(body)
}

/**
 * RF-06 — PUT api/auth/me/password: cambia la propia contraseña, invalida sesiones previas
 * y reemplaza el JWT local con el nuevo token emitido por la API.
 */
export async function cambiarMiPassword(payload: CambiarMiPasswordPayload): Promise<Sesion> {
  const { data } = await api.put<Sesion>('/auth/me/password', payload)
  actualizarSesion(data)
  return data
}
