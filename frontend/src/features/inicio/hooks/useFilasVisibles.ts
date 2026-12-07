import { useEffect, useState, type RefObject } from 'react'

const ANCHO_MIN_MAIN_PX = 920
const MEDIA_ALTO_DESKTOP = '(min-height: 740px)'

const anchoContenidoMain = (elemento: HTMLElement): number => {
  const main = elemento.closest('main')
  if (!main) return window.innerWidth
  const estilos = getComputedStyle(main)
  return (
    main.clientWidth -
    (parseFloat(estilos.paddingLeft) || 0) -
    (parseFloat(estilos.paddingRight) || 0)
  )
}

interface OpcionesFilasVisibles {
  /** Alto fijo exacto de cada fila (incluyendo borde/separador), en píxeles. */
  alturaFilaPx: number
  /** Cantidad total de ítems disponibles (sirve para reservar o no el pie de resumen). */
  totalItems: number
  /** Espacio vertical a reservar para el pie compacto cuando no entran todos los ítems. */
  reservaPiePx?: number
  /** Mínimo de filas a mostrar incluso en ventanas muy bajas. */
  minimo?: number
  /** Cantidad fija a usar en layouts apilados/bajos o antes de la primera medición. */
  fallback?: number
}

/**
 * Calcula cuántas filas de altura fija entran enteras dentro de un contenedor flex acotado
 * en desktop (main ≥ 920px y alto ≥ 740px), reaccionando al redimensionamiento y al colapso
 * del sidebar sin disparar nuevas consultas.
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

    const main = elemento.closest('main')
    const mediaAlto = window.matchMedia(MEDIA_ALTO_DESKTOP)

    const actualizar = () => {
      if (!mediaAlto.matches || anchoContenidoMain(elemento) < ANCHO_MIN_MAIN_PX) {
        setAlturaContenedor(null)
        return
      }
      setAlturaContenedor(elemento.clientHeight)
    }

    actualizar()

    const observer = new ResizeObserver(() => actualizar())
    observer.observe(elemento)
    if (main) observer.observe(main)
    mediaAlto.addEventListener('change', actualizar)

    return () => {
      observer.disconnect()
      mediaAlto.removeEventListener('change', actualizar)
    }
  }, [ref])

  if (alturaContenedor === null || alturaContenedor <= 0) return fallback

  const maxSinPie = Math.floor(alturaContenedor / alturaFilaPx)
  if (totalItems <= maxSinPie) return Math.max(minimo, maxSinPie)

  const maxConPie = Math.floor((alturaContenedor - reservaPiePx) / alturaFilaPx)
  return Math.max(minimo, maxConPie)
}
