import { useEffect, useState, type RefObject } from 'react'

const MEDIA_DESKTOP = '(min-width: 1024px)'

interface OpcionesFilasVisibles {
  /** Alto fijo exacto de cada fila (incluyendo borde/separador), en píxeles. */
  alturaFilaPx: number
  /** Cantidad total de ítems disponibles (sirve para reservar o no el pie de resumen). */
  totalItems: number
  /** Espacio vertical a reservar para el pie compacto cuando no entran todos los ítems. */
  reservaPiePx?: number
  /** Mínimo de filas a mostrar incluso en ventanas muy bajas. */
  minimo?: number
  /** Cantidad fija a usar en layouts apilados (< lg) o antes de la primera medición. */
  fallback?: number
}

/**
 * Calcula cuántas filas de altura fija entran enteras dentro de un contenedor flex acotado
 * en desktop (`lg:`), reaccionando al redimensionamiento sin disparar nuevas consultas.
 */
export function useFilasVisibles(
  ref: RefObject<HTMLElement | null>,
  {
    alturaFilaPx,
    totalItems,
    reservaPiePx = 0,
    minimo = 1,
    fallback = 4,
  }: OpcionesFilasVisibles,
): number {
  const [alturaContenedor, setAlturaContenedor] = useState<number | null>(null)

  useEffect(() => {
    const elemento = ref.current
    if (!elemento || typeof window === 'undefined') return

    const media = window.matchMedia(MEDIA_DESKTOP)

    const actualizar = () => {
      if (!media.matches) {
        setAlturaContenedor(null)
        return
      }
      setAlturaContenedor(elemento.clientHeight)
    }

    actualizar()

    const observer = new ResizeObserver(() => actualizar())
    observer.observe(elemento)
    media.addEventListener('change', actualizar)

    return () => {
      observer.disconnect()
      media.removeEventListener('change', actualizar)
    }
  }, [ref])

  if (alturaContenedor === null || alturaContenedor <= 0) return fallback

  const maxSinPie = Math.floor(alturaContenedor / alturaFilaPx)
  if (totalItems <= maxSinPie) return Math.max(minimo, maxSinPie)

  const maxConPie = Math.floor((alturaContenedor - reservaPiePx) / alturaFilaPx)
  return Math.max(minimo, maxConPie)
}
