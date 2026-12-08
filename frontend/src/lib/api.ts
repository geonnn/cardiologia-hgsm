import axios from 'axios'
import { cerrarSesionLocal, obtenerSesion } from './sesion'

/**
 * Cliente HTTP de la WebApi. En desarrollo, Vite redirige `/api` a la API
 * (ver `server.proxy` en vite.config.ts). Se puede sobrescribir con VITE_API_URL.
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
})

// Todos los endpoints (salvo el login) exigen el JWT de la sesión
api.interceptors.request.use((config) => {
  const sesion = obtenerSesion()
  if (sesion) config.headers.Authorization = `Bearer ${sesion.accessToken}`
  return config
})

// Si el token venció o fue invalidado (logout en otro dispositivo, cambio de contraseña, usuario eliminado),
// la API responde 401: se borra la sesión y las rutas protegidas redirigen al login.
// El 401 del propio login son credenciales inválidas, no una sesión vencida.
api.interceptors.response.use(undefined, (error: unknown) => {
  if (axios.isAxiosError(error) && error.response?.status === 401 && !error.config?.url?.endsWith('/auth/login')) {
    const authHeader = error.config?.headers?.Authorization
    const tokenEnviado =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7)
        : undefined
    const tokenActual = obtenerSesion()?.accessToken
    // Si ya se renovó el token (ej. cambio de contraseña), un 401 tardío del token previo no debe cerrar la sesión vigente
    if (!tokenActual || !tokenEnviado || tokenEnviado === tokenActual) {
      cerrarSesionLocal()
    }
  }
  return Promise.reject(error)
})

/** Respuesta de error de la API (ProblemDetails, RFC 7807) generada por ApiControllerBase. */
export interface ProblemDetails {
  title?: string
  detail?: string
  status?: number
  /** Código del error de dominio, ej. "Cama.NumeroDuplicado" (errores no de validación). */
  code?: string
  /** Errores de validación: clave = código del error o nombre del campo. */
  errors?: Record<string, string[]>
}

const problemaDe = (error: unknown): ProblemDetails | undefined => {
  if (!axios.isAxiosError(error)) return undefined
  const data = error.response?.data
  return typeof data === 'object' && data !== null ? (data as ProblemDetails) : undefined
}

const MENSAJE_POR_STATUS: Record<number, string> = {
  502: 'El servidor no está disponible en este momento. Intentá nuevamente en unos segundos.',
  503: 'El servidor no está disponible en este momento. Intentá nuevamente en unos segundos.',
  504: 'El servidor tardó demasiado en responder. Intentá nuevamente.',
  500: 'Ocurrió un error interno en el servidor.',
}

/** Mensaje legible para mostrar al usuario a partir de cualquier error de la API. */
export function mensajeDeError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return 'No se pudo conectar con el servidor.'
    const problema = problemaDe(error)
    const primerErrorDeValidacion = problema?.errors ? Object.values(problema.errors).flat()[0] : undefined
    return (
      primerErrorDeValidacion ??
      problema?.detail ??
      problema?.title ??
      MENSAJE_POR_STATUS[error.response.status] ??
      `Error inesperado (${error.response.status}).`
    )
  }
  return error instanceof Error ? error.message : 'Ocurrió un error inesperado.'
}

/** Códigos de error de dominio presentes en la respuesta (ej. ["Cama.NumeroDuplicado"]). */
export function codigosDeError(error: unknown): string[] {
  const problema = problemaDe(error)
  if (!problema) return []
  return [...(problema.code ? [problema.code] : []), ...Object.keys(problema.errors ?? {})]
}

/** Mapa código → primer mensaje legible para respuestas `ProblemDetails` / `ValidationProblemDetails`. */
export function mensajesPorCodigo(error: unknown): Record<string, string> {
  const problema = problemaDe(error)
  if (!problema) return {}
  const resultado: Record<string, string> = {}
  if (problema.code) resultado[problema.code] = mensajeDeError(error)
  if (problema.errors) {
    for (const [codigo, mensajes] of Object.entries(problema.errors)) {
      if (mensajes[0]) resultado[codigo] = mensajes[0]
    }
  }
  return resultado
}
