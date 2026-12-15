const PREFIJO_FILTROS = 'cardiologia.filtros.'

const claveCompleta = (clave: string) => `${PREFIJO_FILTROS}${clave}`

/**
 * Lee un objeto de filtros desde `localStorage` y lo combina con los valores iniciales.
 * Ante JSON inválido o restricciones de acceso al storage devuelve `iniciales`.
 */
export function leerFiltrosGuardados<T extends object>(clave: string, iniciales: T): T {
  try {
    const guardado = localStorage.getItem(claveCompleta(clave))
    if (!guardado) return iniciales
    const parsed: unknown = JSON.parse(guardado)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return iniciales
    }
    return { ...iniciales, ...(parsed as Partial<T>) }
  } catch {
    return iniciales
  }
}

/** Guarda un objeto de filtros en `localStorage`. Si el storage no está disponible, se ignora. */
export function guardarFiltros<T extends object>(clave: string, valor: T): void {
  try {
    localStorage.setItem(claveCompleta(clave), JSON.stringify(valor))
  } catch {
    // Sin persistencia disponible (ej. cuota llena o modo privado estricto).
  }
}

/** Elimina los filtros persistidos de una vista puntual. */
export function eliminarFiltros(clave: string): void {
  try {
    localStorage.removeItem(claveCompleta(clave))
  } catch {
    // Ignorar errores de acceso al storage.
  }
}

/** Elimina todos los filtros persistidos del sistema (se llama al cerrar o iniciar sesión). */
export function limpiarTodosLosFiltros(): void {
  try {
    const clavesAEliminar: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith(PREFIJO_FILTROS)) {
        clavesAEliminar.push(key)
      }
    }
    for (const key of clavesAEliminar) {
      localStorage.removeItem(key)
    }
  } catch {
    // Ignorar errores de acceso al storage.
  }
}
