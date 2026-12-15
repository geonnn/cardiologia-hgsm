/** Normaliza un texto para comparaciones y búsquedas sin distinguir mayúsculas ni tildes/diacríticos. */
export function normalizarBusqueda(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

/** Verifica si `texto` contiene `busqueda` sin distinguir mayúsculas ni tildes/diacríticos. */
export function contieneSinTildes(texto: string, busqueda: string): boolean {
  const termino = normalizarBusqueda(busqueda.trim())
  if (!termino) return true
  return normalizarBusqueda(texto).includes(termino)
}

/**
 * Devuelve el rango `[inicio, fin)` dentro de `texto` (en índices originales) correspondiente
 * a la primera coincidencia de `busqueda` ignorando mayúsculas y tildes, o `null` si no coincide.
 */
export function rangoCoincidenciaSinTildes(texto: string, busqueda: string): [number, number] | null {
  const termino = normalizarBusqueda(busqueda)
  if (!termino) return null

  let normalizado = ''
  const inicios: number[] = []
  const fines: number[] = []

  let i = 0
  while (i < texto.length) {
    const start = i
    const cp = texto.codePointAt(i)!
    i += cp > 0xffff ? 2 : 1
    while (i < texto.length && /[\u0300-\u036f]/.test(texto[i])) {
      i++
    }
    const fragmento = normalizarBusqueda(texto.slice(start, i))
    for (let k = 0; k < fragmento.length; k++) {
      normalizado += fragmento[k]
      inicios.push(start)
      fines.push(i)
    }
  }

  const idx = normalizado.indexOf(termino)
  if (idx < 0) return null
  return [inicios[idx], fines[idx + termino.length - 1]]
}
