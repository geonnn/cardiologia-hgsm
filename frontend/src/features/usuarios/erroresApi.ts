import { codigosDeError, mensajeDeError } from '@/lib/api'

/**
 * Reparte el error de la API entre los campos del formulario según el código
 * (ej. "Usuario.EmailDuplicado", "Usuario.PasswordRequiresDigit", "Nombre").
 * Lo que no corresponde a ningún campo queda en `general`.
 */
export function erroresPorCampo<TCampo extends string>(
  error: unknown,
  campos: ReadonlyArray<{ campo: TCampo; patron: RegExp }>,
): { porCampo: Partial<Record<TCampo, string>>; general?: string } {
  const mensaje = mensajeDeError(error)
  const porCampo: Partial<Record<TCampo, string>> = {}
  for (const codigo of codigosDeError(error)) {
    const coincidencia = campos.find(({ patron }) => patron.test(codigo))
    if (coincidencia && !porCampo[coincidencia.campo]) porCampo[coincidencia.campo] = mensaje
  }
  return Object.keys(porCampo).length > 0 ? { porCampo } : { porCampo, general: mensaje }
}
