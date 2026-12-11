const REGEX_SOLO_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/
const REGEX_FECHA_TEXTO = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/
const REGEX_HORA = /^(\d{2}):(\d{2})$/
const REGEX_FECHA_HORA_LOCAL = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/
const REGEX_FECHA_HORA_TEXTO = /^(\d{1,2}\/\d{1,2}\/\d{4})\s+(\d{1,2}):(\d{2})$/
const REGEX_FECHA_HORA_ISO_PEGADA = /^(\d{4}-\d{2}-\d{2})[T\s](\d{2}:\d{2})$/
const MS_POR_DIA = 86_400_000
const ANIO_MINIMO = 1900
const ANIO_MAXIMO = 2100

const pad = (n: number) => String(n).padStart(2, '0')

const esFechaCalendarioValida = (anio: number, mes: number, dia: number): boolean => {
  if (anio < ANIO_MINIMO || anio > ANIO_MAXIMO || mes < 1 || mes > 12 || dia < 1 || dia > 31) {
    return false
  }
  const d = new Date(anio, mes - 1, dia, 12, 0, 0)
  return d.getFullYear() === anio && d.getMonth() === mes - 1 && d.getDate() === dia
}

const inicioDelDia = (fecha: Date | string) => {
  if (typeof fecha === 'string') {
    const match = REGEX_SOLO_FECHA.exec(fecha)
    if (match) {
      return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    }
  }
  const d = new Date(fecha)
  d.setHours(0, 0, 0, 0)
  return d
}

/**
 * Formatea una fecha a `dd/mm/aaaa`.
 * - Si recibe un DateOnly (`"YYYY-MM-DD"`), evita el desplazamiento UTC (-1 día).
 * - Si recibe un instante ISO (`DateTimeOffset`) o `Date`, formatea en la zona horaria del navegador.
 */
export const formatearFecha = (fecha: Date | string): string => {
  if (typeof fecha === 'string') {
    const match = REGEX_SOLO_FECHA.exec(fecha)
    if (match) {
      return `${match[3]}/${match[2]}/${match[1]}`
    }
  }
  const d = new Date(fecha)
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
}

/** Formatea un instante ISO (`DateTimeOffset`) o `Date` a `dd/mm/aaaa HH:mm` en hora local del navegador. */
export const formatearFechaHora = (fecha: Date | string): string => {
  const d = new Date(fecha)
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Formatea un instante ISO de forma compacta (`Hoy HH:mm`, `Ayer HH:mm` o `dd/mm HH:mm`). */
export const formatearFechaHoraCorta = (iso: string): string => {
  const d = new Date(iso)
  const hora = `${pad(d.getHours())}:${pad(d.getMinutes())}`
  const dias = diasDesde(iso)
  if (dias === 0) return `Hoy ${hora}`
  if (dias === 1) return `Ayer ${hora}`
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${hora}`
}

/** Fecha actual local en formato `YYYY-MM-DD`. */
export const hoyIso = (): string => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Fecha y hora actual local en formato `YYYY-MM-DDTHH:mm`. */
export const ahoraInputLocal = (): string => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Convierte un instante ISO (`DateTimeOffset`) a `YYYY-MM-DDTHH:mm` en hora local. */
export const isoAInputLocal = (iso: string): string => {
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/**
 * Convierte un valor fecha-hora local (`"YYYY-MM-DDTHH:mm"`)
 * a ISO 8601 UTC (`"...Z"`) listo para enviar a campos `DateTimeOffset` de la API.
 */
export const inputLocalAIsoUtc = (valor: string): string => new Date(valor).toISOString()

/** Convierte `"YYYY-MM-DD"` a `Date` local al mediodía (evita desfasajes UTC y DST). */
export const isoADateLocal = (iso: string): Date | undefined => {
  const match = REGEX_SOLO_FECHA.exec(iso.trim())
  if (!match) return undefined
  const anio = Number(match[1])
  const mes = Number(match[2])
  const dia = Number(match[3])
  if (!esFechaCalendarioValida(anio, mes, dia)) return undefined
  return new Date(anio, mes - 1, dia, 12, 0, 0)
}

/** Convierte un `Date` local a `"YYYY-MM-DD"`. */
export const dateLocalAIso = (fecha: Date): string =>
  `${fecha.getFullYear()}-${pad(fecha.getMonth() + 1)}-${pad(fecha.getDate())}`

/** Formatea `"YYYY-MM-DD"` a `"dd/mm/aaaa"`, o `""` si está vacío o inválido. */
export const formatearFechaTexto = (iso: string): string => {
  const d = isoADateLocal(iso)
  if (!d) return ''
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
}

/**
 * Parsea `"dd/mm/aaaa"` (o `"YYYY-MM-DD"` pegado) validando fecha real de calendario.
 * Devuelve `"YYYY-MM-DD"` o `null` si no es válida.
 */
export const parsearFechaTexto = (texto: string): string | null => {
  const limpio = texto.trim()
  const isoMatch = REGEX_SOLO_FECHA.exec(limpio)
  if (isoMatch) {
    const anio = Number(isoMatch[1])
    const mes = Number(isoMatch[2])
    const dia = Number(isoMatch[3])
    return esFechaCalendarioValida(anio, mes, dia) ? limpio : null
  }
  const match = REGEX_FECHA_TEXTO.exec(limpio)
  if (!match) return null
  const dia = Number(match[1])
  const mes = Number(match[2])
  const anio = Number(match[3])
  if (!esFechaCalendarioValida(anio, mes, dia)) return null
  return `${anio}-${pad(mes)}-${pad(dia)}`
}

/** Parsea `"HH:mm"` (o `"H:mm"`) en rango `00:00`–`23:59`. Devuelve `"HH:mm"` o `null`. */
export const parsearHoraTexto = (texto: string): string | null => {
  const limpio = texto.trim()
  const match = /^(\d{1,2}):(\d{2})$/.exec(limpio)
  if (!match) return null
  const horas = Number(match[1])
  const minutos = Number(match[2])
  if (horas < 0 || horas > 23 || minutos < 0 || minutos > 59) return null
  return `${pad(horas)}:${pad(minutos)}`
}

/** Separa `"YYYY-MM-DDTHH:mm"` en `{ fecha, hora }` validados. */
export const separarFechaHoraLocal = (valor: string): { fecha: string; hora: string } => {
  const match = REGEX_FECHA_HORA_LOCAL.exec(valor.trim())
  if (!match) return { fecha: '', hora: '' }
  const fecha = isoADateLocal(match[1]) ? match[1] : ''
  const hora = parsearHoraTexto(match[2]) ?? ''
  if (!fecha || !hora) return { fecha: '', hora: '' }
  return { fecha, hora }
}

/** Combina `"YYYY-MM-DD"` y `"HH:mm"` en `"YYYY-MM-DDTHH:mm"` (o `""` si falta fecha). */
export const combinarFechaHoraLocal = (fecha: string, hora: string): string => {
  if (!isoADateLocal(fecha)) return ''
  const horaValida = REGEX_HORA.test(hora) ? parsearHoraTexto(hora) : null
  return `${fecha}T${horaValida ?? '00:00'}`
}

/** Formatea `"YYYY-MM-DDTHH:mm"` a `"dd/mm/aaaa HH:mm"`, o `""` si está vacío o inválido. */
export const formatearFechaHoraTexto = (valor: string): string => {
  const { fecha, hora } = separarFechaHoraLocal(valor)
  if (!fecha || !hora) return ''
  return `${formatearFechaTexto(fecha)} ${hora}`
}

/**
 * Parsea `"dd/mm/aaaa HH:mm"` (o `"YYYY-MM-DDTHH:mm"` / `"YYYY-MM-DD HH:mm"` pegado).
 * Devuelve `"YYYY-MM-DDTHH:mm"` o `null` si no es válida.
 */
export const parsearFechaHoraTexto = (texto: string): string | null => {
  const limpio = texto.trim()
  const isoMatch = REGEX_FECHA_HORA_ISO_PEGADA.exec(limpio)
  if (isoMatch) {
    const fecha = parsearFechaTexto(isoMatch[1])
    const hora = parsearHoraTexto(isoMatch[2])
    return fecha && hora ? `${fecha}T${hora}` : null
  }
  const match = REGEX_FECHA_HORA_TEXTO.exec(limpio)
  if (!match) return null
  const fecha = parsearFechaTexto(match[1])
  const hora = parsearHoraTexto(`${match[2]}:${match[3]}`)
  return fecha && hora ? `${fecha}T${hora}` : null
}

/** Días completos transcurridos desde `fecha` hasta hoy. */
export const diasDesde = (fecha: Date | string) =>
  Math.round((inicioDelDia(new Date()).getTime() - inicioDelDia(fecha).getTime()) / MS_POR_DIA)

/** Días calendario transcurridos entre `inicio` y `fin` (mínimo 0). */
export const diasEntre = (inicio: Date | string, fin: Date | string) =>
  Math.max(0, Math.round((inicioDelDia(fin).getTime() - inicioDelDia(inicio).getTime()) / MS_POR_DIA))

/** Indica si un rango de fechas `YYYY-MM-DD` está invertido (`desde > hasta`). */
export const esRangoFechasInvalido = (desde: string, hasta: string): boolean =>
  Boolean(desde && hasta && desde > hasta)

/** Desplaza una fecha `meses` meses calendario acotando al último día válido del mes destino. */
export const sumarMeses = (base: Date, meses: number): Date => {
  const destino = new Date(base.getTime())
  const diaOriginal = destino.getDate()
  destino.setDate(1)
  destino.setMonth(destino.getMonth() + meses)
  const ultimoDiaMes = new Date(destino.getFullYear(), destino.getMonth() + 1, 0).getDate()
  destino.setDate(Math.min(diaOriginal, ultimoDiaMes))
  return destino
}

/**
 * Desplaza una fecha `meses` meses calendario en UTC (equivalente exacto a `DateTimeOffset.ToUniversalTime().AddMonths`
 * de .NET), evitando discrepancias en los bordes de mes entre hora local y UTC del servidor.
 */
export const sumarMesesUtc = (base: Date, meses: number): Date => {
  const totalMeses = base.getUTCFullYear() * 12 + base.getUTCMonth() + meses
  const anioDestino = Math.floor(totalMeses / 12)
  const mesDestino = ((totalMeses % 12) + 12) % 12
  const ultimoDiaMes = new Date(Date.UTC(anioDestino, mesDestino + 1, 0)).getUTCDate()
  const diaClamped = Math.min(base.getUTCDate(), ultimoDiaMes)
  return new Date(
    Date.UTC(
      anioDestino,
      mesDestino,
      diaClamped,
      base.getUTCHours(),
      base.getUTCMinutes(),
      base.getUTCSeconds(),
      base.getUTCMilliseconds(),
    ),
  )
}

/** Fecha ISO de hace `dias` días (útil para datos de prueba). */
export const haceDias = (dias: number) => {
  const d = new Date()
  d.setDate(d.getDate() - dias)
  return d.toISOString()
}
