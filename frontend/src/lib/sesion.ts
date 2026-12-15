import { useSyncExternalStore } from 'react'
import { limpiarTodosLosFiltros } from './filtros'

/** Usuario logueado (UsuarioActualDto del backend). */
export interface UsuarioActual {
  id: string
  nombre: string
  apellido: string
  email: string
  roles: string[]
}

/** Sesión emitida por POST api/auth/login (SesionDto del backend). */
export interface Sesion {
  /** JWT que se manda en `Authorization: Bearer <token>`. */
  accessToken: string
  /** Fecha ISO en la que vence el token (el backend lo emite por 12 horas). */
  expiraEn: string
  usuario: UsuarioActual
}

/** Roles del sistema (`Rol.Todos` en el backend). */
export const ROL_ADMINISTRADOR = 'Administrador'
export const ROL_USUARIO = 'Usuario'

/**
 * El administrador sólo gestiona usuarios (RF-02, RF-07 a RF-09);
 * el resto del personal usa las funciones asistenciales y no ve la administración.
 */
export const esAdministrador = (usuario: UsuarioActual | undefined | null) =>
  usuario?.roles.includes(ROL_ADMINISTRADOR) ?? false

/** Página de inicio según el rol: a donde se redirige al entrar o al intentar abrir una vista no permitida. */
export const inicioSegunRol = (usuario: UsuarioActual | undefined | null) =>
  esAdministrador(usuario) ? '/usuarios' : '/'

/** Indica si el rol del usuario habilita el acceso a una ruta interna dada. */
export const puedeAccederARuta = (
  usuario: UsuarioActual | undefined | null,
  ruta: string,
): boolean => {
  const pathname = ruta.split(/[?#]/)[0]
  if (pathname === '/mi-cuenta') return true
  const esRutaAdmin = pathname === '/usuarios' || pathname.startsWith('/usuarios/')
  return esAdministrador(usuario) ? esRutaAdmin : !esRutaAdmin
}

const CLAVE = 'cardiologia.sesion'
const suscriptores = new Set<() => void>()

const vencida = (sesion: Sesion) => Date.parse(sesion.expiraEn) <= Date.now()

function leer(): Sesion | null {
  try {
    const guardada = localStorage.getItem(CLAVE)
    if (!guardada) {
      limpiarTodosLosFiltros()
      return null
    }
    const sesion = JSON.parse(guardada) as Sesion
    if (sesion.accessToken && !vencida(sesion)) {
      return sesion
    }
    limpiarTodosLosFiltros()
    return null
  } catch {
    limpiarTodosLosFiltros()
    return null
  }
}

// Se cachea para que useSyncExternalStore reciba siempre el mismo objeto mientras no cambie
let actual: Sesion | null = leer()
// Distingue un cierre de sesión voluntario (no conservar `state.desde`) de un vencimiento o acceso directo
let salidaExplicita = false

function notificar() {
  for (const suscriptor of suscriptores) suscriptor()
}

export const esSalidaExplicita = () => salidaExplicita

export function limpiarSalidaExplicita() {
  salidaExplicita = false
}

/** Sesión vigente o null (un token vencido cuenta como sin sesión). Sin efectos: React la usa durante el render. */
export function obtenerSesion(): Sesion | null {
  return actual && !vencida(actual) ? actual : null
}

export function guardarSesion(sesion: Sesion) {
  salidaExplicita = false
  limpiarTodosLosFiltros()
  actual = sesion
  localStorage.setItem(CLAVE, JSON.stringify(sesion))
  notificar()
}

/** Reemplaza el token y los datos de la sesión vigente sin limpiar filtros persistidos (ej. RF-06). */
export function actualizarSesion(sesion: Sesion) {
  actual = sesion
  localStorage.setItem(CLAVE, JSON.stringify(sesion))
  notificar()
}

/** Actualiza los datos del usuario en la sesión vigente sin reiniciar la sesión ni limpiar filtros (ej. RF-05). */
export function actualizarUsuarioSesion(cambios: Partial<UsuarioActual>) {
  if (!actual) return
  actual = {
    ...actual,
    usuario: { ...actual.usuario, ...cambios },
  }
  localStorage.setItem(CLAVE, JSON.stringify(actual))
  notificar()
}

/** Borra la sesión del navegador (no llama a la API). Las rutas protegidas redirigen al login. */
export function cerrarSesionLocal(esSalidaManual = false) {
  salidaExplicita = esSalidaManual
  limpiarTodosLosFiltros()
  if (actual === null && localStorage.getItem(CLAVE) === null) return
  actual = null
  localStorage.removeItem(CLAVE)
  notificar()
}

function suscribir(callback: () => void) {
  suscriptores.add(callback)
  // Si se cierra o abre sesión en otra pestaña, esta también se entera
  const alCambiarStorage = (e: StorageEvent) => {
    if (e.key !== CLAVE) return
    actual = leer()
    callback()
  }
  window.addEventListener('storage', alCambiarStorage)
  return () => {
    suscriptores.delete(callback)
    window.removeEventListener('storage', alCambiarStorage)
  }
}

/** Sesión actual; el componente se vuelve a renderizar cuando se inicia o se cierra sesión. */
export function useSesion(): Sesion | null {
  return useSyncExternalStore(suscribir, obtenerSesion)
}
