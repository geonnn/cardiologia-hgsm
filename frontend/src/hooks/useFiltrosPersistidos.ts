import { useCallback, useEffect, useState } from 'react'
import { eliminarFiltros, guardarFiltros, leerFiltrosGuardados } from '@/lib/filtros'
import { obtenerSesion } from '@/lib/sesion'

const sonIguales = <T extends object>(a: T, b: T): boolean => {
  const claves = Object.keys(b) as Array<keyof T>
  return claves.every((k) => a[k] === b[k])
}

/**
 * Estado de filtros persistido en `localStorage` bajo `cardiologia.filtros.<clave>`.
 * Se mantiene al cambiar de página o recargar mientras dure la sesión y se limpia
 * automáticamente al cerrar o iniciar una nueva sesión desde `src/lib/sesion.ts`.
 *
 * `iniciales` debe ser una referencia estable (constante a nivel de módulo).
 */
export function useFiltrosPersistidos<T extends object>(
  clave: string,
  iniciales: T,
  normalizar?: (cargado: T) => T,
) {
  const [filtros, setFiltrosState] = useState<T>(() => {
    const cargado = leerFiltrosGuardados(clave, iniciales)
    return normalizar ? normalizar(cargado) : cargado
  })

  useEffect(() => {
    if (!obtenerSesion()) return
    if (sonIguales(filtros, iniciales)) {
      eliminarFiltros(clave)
    } else {
      guardarFiltros(clave, filtros)
    }
  }, [clave, filtros, iniciales])

  const actualizarFiltros = useCallback((cambios: Partial<T> | ((prev: T) => T)) => {
    setFiltrosState((prev) =>
      typeof cambios === 'function' ? cambios(prev) : { ...prev, ...cambios },
    )
  }, [])

  const reiniciarFiltros = useCallback(() => {
    setFiltrosState(iniciales)
  }, [iniciales])

  return [filtros, actualizarFiltros, reiniciarFiltros] as const
}
