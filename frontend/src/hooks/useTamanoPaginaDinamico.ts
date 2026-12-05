import { useLayoutEffect, useState, type RefObject } from 'react'

const MEDIA_DESKTOP = '(min-width: 1024px)'

interface OpcionesTamanoPaginaDinamico {
  /** Alto fijo exacto de cada fila (incluyendo separador), en píxeles. */
  alturaFilaPx: number
  /** Espacio vertical fijo ocupado dentro del contenedor (encabezado de tabla, pie, márgenes). */
  reservaFijaPx: number
  /** Mínimo de filas por página incluso en pantallas bajas. */
  minimo?: number
  /** Máximo de filas por página (acotado al límite del backend). */
  maximo?: number
  /** Cantidad fija a usar en layouts apilados (< lg). */
  fallback?: number
  /** Debounce en ms al redimensionar la ventana para no disparar consultas intermedias. */
  debounceMs?: number
}

/**
 * Calcula el `pageSize` óptimo de una tabla paginada según la altura disponible
 * de su contenedor en desktop (`lg:`), midiendo de forma síncrona antes del primer pintado
 * para evitar una consulta inicial con tamaño incorrecto.
 *
 * Devuelve `null` únicamente antes de la primera medición sincrónica.
 */
export function useTamanoPaginaDinamico(
  ref: RefObject<HTMLElement | null>,
  {
    alturaFilaPx,
    reservaFijaPx,
    minimo = 5,
    maximo = 50,
    fallback = 10,
    debounceMs = 150,
  }: OpcionesTamanoPaginaDinamico,
): number | null {
  const [pageSize, setPageSize] = useState<number | null>(null)

  useLayoutEffect(() => {
    const elemento = ref.current
    if (!elemento || typeof window === 'undefined') {
      setPageSize(fallback)
      return
    }

    const media = window.matchMedia(MEDIA_DESKTOP)
    let timer: ReturnType<typeof setTimeout> | undefined

    const calcular = (): number => {
      if (!media.matches) return fallback
      const disponible = elemento.clientHeight - reservaFijaPx
      if (disponible <= 0) return minimo
      const filas = Math.floor(disponible / alturaFilaPx)
      return Math.min(maximo, Math.max(minimo, filas))
    }

    setPageSize(calcular())

    const programarActualizacion = () => {
      if (timer !== undefined) clearTimeout(timer)
      timer = setTimeout(() => {
        const nuevo = calcular()
        setPageSize((prev) => (prev === nuevo ? prev : nuevo))
      }, debounceMs)
    }

    const observer = new ResizeObserver(programarActualizacion)
    observer.observe(elemento)
    media.addEventListener('change', programarActualizacion)

    return () => {
      if (timer !== undefined) clearTimeout(timer)
      observer.disconnect()
      media.removeEventListener('change', programarActualizacion)
    }
  }, [ref, alturaFilaPx, reservaFijaPx, minimo, maximo, fallback, debounceMs])

  return pageSize
}
