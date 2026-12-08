import type { Cama, Sector } from './types'

export const MAX_NUMERO_CAMA = 99999

export interface NuevaCamaValores {
  /** Texto tal como lo escribió el usuario. */
  numero: string
  sector: Sector
}

export type NuevaCamaErrores = Partial<Record<keyof NuevaCamaValores, string>>

/**
 * Reglas de RF-10:
 * - Número de cama: entero entre 1 y 99999.
 * - Único entre camas de un mismo sector.
 */
export function validarNuevaCama(valores: NuevaCamaValores, camasExistentes: ReadonlyArray<Cama>): NuevaCamaErrores {
  const texto = valores.numero.trim()

  if (!texto) return { numero: 'Ingresá el número de cama.' }

  const numero = Number(texto)
  if (!/^\d+$/.test(texto) || !Number.isSafeInteger(numero) || numero <= 0 || numero > MAX_NUMERO_CAMA) {
    return { numero: `El número de cama debe ser un número entero entre 1 y ${MAX_NUMERO_CAMA}.` }
  }

  if (camasExistentes.some((c) => c.sector === valores.sector && c.numero === numero)) {
    return { numero: `Ya existe la cama ${numero} en ${valores.sector}.` }
  }

  return {}
}

export const tieneErrores = (errores: NuevaCamaErrores) => Object.values(errores).some(Boolean)
