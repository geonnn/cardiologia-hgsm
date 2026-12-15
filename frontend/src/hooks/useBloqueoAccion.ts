import { useEffect, useRef, useState } from 'react'

type ModoBloqueo = 'siempre' | 'en-exito' | 'nunca'

/**
 * Evita ejecuciones duplicadas por doble clic en modales de confirmación/cancelación y formularios:
 * - Usa un `ref` síncrono para ignorar un segundo clic incluso antes del re-render de `disabled`.
 * - `ejecutando`: `true` mientras corre la operación (para textos como "Eliminando…" / "Guardando…").
 * - `bloqueado`: `true` mientras corre la operación o cuando el modal ya empezó a cerrarse (`open === false`).
 */
export function useBloqueoAccion(open?: boolean) {
  const [ejecutando, setEjecutando] = useState(false)
  const bloqueadoRef = useRef(false)

  useEffect(() => {
    if (open) {
      bloqueadoRef.current = false
    }
  }, [open])

  const ejecutar = async (
    accion: () => Promise<unknown>,
    modo: ModoBloqueo = 'nunca',
  ) => {
    if (open === false || bloqueadoRef.current) return
    bloqueadoRef.current = true
    setEjecutando(true)
    try {
      await accion()
      if (modo === 'nunca') {
        bloqueadoRef.current = false
        setEjecutando(false)
      } else if (modo === 'siempre') {
        setEjecutando(false)
      }
    } catch (error) {
      if (modo === 'siempre') {
        setEjecutando(false)
      } else {
        bloqueadoRef.current = false
        setEjecutando(false)
      }
      throw error
    }
  }

  return {
    ejecutando,
    bloqueado: ejecutando || open === false,
    ejecutar,
  }
}
