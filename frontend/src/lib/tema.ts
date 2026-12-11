import { useSyncExternalStore } from 'react'

/** Preferencia elegida por el usuario; por defecto sigue la del sistema operativo. */
export type PreferenciaTema = 'sistema' | 'claro' | 'oscuro'

/** Tema efectivamente aplicado en el documento luego de resolver `'sistema'`. */
export type TemaEfectivo = 'claro' | 'oscuro'

interface EstadoTema {
  preferencia: PreferenciaTema
  temaEfectivo: TemaEfectivo
}

const CLAVE = 'cardiologia.tema'
const MEDIA_QUERY_OSCURO = '(prefers-color-scheme: dark)'

const suscriptores = new Set<() => void>()
let inicializado = false

function esPreferenciaValida(valor: string | null): valor is PreferenciaTema {
  return valor === 'sistema' || valor === 'claro' || valor === 'oscuro'
}

function leerPreferencia(): PreferenciaTema {
  try {
    const guardada = localStorage.getItem(CLAVE)
    return esPreferenciaValida(guardada) ? guardada : 'sistema'
  } catch {
    return 'sistema'
  }
}

function sistemaPrefiereOscuro(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia(MEDIA_QUERY_OSCURO).matches
}

function resolverTema(preferencia: PreferenciaTema): TemaEfectivo {
  if (preferencia === 'oscuro') return 'oscuro'
  if (preferencia === 'claro') return 'claro'
  return sistemaPrefiereOscuro() ? 'oscuro' : 'claro'
}

function aplicarEnDocumento(temaEfectivo: TemaEfectivo) {
  if (typeof document === 'undefined') return
  const esOscuro = temaEfectivo === 'oscuro'
  document.documentElement.classList.toggle('dark', esOscuro)
  document.documentElement.style.colorScheme = esOscuro ? 'dark' : 'light'
}

function crearEstado(preferencia: PreferenciaTema): EstadoTema {
  return {
    preferencia,
    temaEfectivo: resolverTema(preferencia),
  }
}

// Se cachea el objeto para que useSyncExternalStore reciba referencia estable si nada cambió
let estadoActual: EstadoTema = crearEstado(leerPreferencia())

function notificar() {
  for (const suscriptor of suscriptores) suscriptor()
}

function sincronizarEstado(nuevaPreferencia: PreferenciaTema) {
  const nuevoEfectivo = resolverTema(nuevaPreferencia)
  aplicarEnDocumento(nuevoEfectivo)
  if (
    estadoActual.preferencia === nuevaPreferencia &&
    estadoActual.temaEfectivo === nuevoEfectivo
  ) {
    return
  }
  estadoActual = {
    preferencia: nuevaPreferencia,
    temaEfectivo: nuevoEfectivo,
  }
  notificar()
}

/**
 * Aplica el tema actual al DOM y registra listeners reactivos para cambios
 * del sistema operativo (`prefers-color-scheme`) y de otras pestañas (`storage`).
 * Es idempotente: puede llamarse al iniciar la app.
 */
export function inicializarTema() {
  sincronizarEstado(leerPreferencia())
  if (inicializado || typeof window === 'undefined') return
  inicializado = true

  if (typeof window.matchMedia === 'function') {
    const mql = window.matchMedia(MEDIA_QUERY_OSCURO)
    const alCambiarSistema = () => {
      if (estadoActual.preferencia === 'sistema') {
        sincronizarEstado('sistema')
      }
    }
    mql.addEventListener('change', alCambiarSistema)
  }

  window.addEventListener('storage', (e: StorageEvent) => {
    if (e.key !== null && e.key !== CLAVE) return
    sincronizarEstado(leerPreferencia())
  })
}

export function obtenerPreferenciaTema(): PreferenciaTema {
  return estadoActual.preferencia
}

export function obtenerTemaEfectivo(): TemaEfectivo {
  return estadoActual.temaEfectivo
}

/** Actualiza la preferencia del usuario, persiste en localStorage y aplica el tema inmediatamente. */
export function setPreferenciaTema(preferencia: PreferenciaTema) {
  try {
    localStorage.setItem(CLAVE, preferencia)
  } catch {
    // Si localStorage no está disponible, igual aplicamos el tema en memoria
  }
  sincronizarEstado(preferencia)
}

function suscribir(callback: () => void) {
  suscriptores.add(callback)
  return () => {
    suscriptores.delete(callback)
  }
}

function obtenerSnapshot(): EstadoTema {
  return estadoActual
}

/**
 * Hook reactivo al tema actual de la aplicación.
 * Devuelve la preferencia seleccionada (`sistema` | `claro` | `oscuro`),
 * el tema resuelto efectivo (`claro` | `oscuro`) y el setter.
 */
export function useTema() {
  const estado = useSyncExternalStore(suscribir, obtenerSnapshot)
  return {
    preferencia: estado.preferencia,
    temaEfectivo: estado.temaEfectivo,
    setTema: setPreferenciaTema,
  }
}
