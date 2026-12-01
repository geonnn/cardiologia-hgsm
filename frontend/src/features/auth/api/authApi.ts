// Acceso a AuthController (api/auth).
import { api } from '@/lib/api'
import { cerrarSesionLocal, guardarSesion, type Sesion } from '@/lib/sesion'

/** Body de POST api/auth/login (LoginRequest del backend). */
export interface Credenciales {
  email: string
  password: string
}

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
    cerrarSesionLocal()
  }
}
