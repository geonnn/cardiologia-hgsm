import { useEffect, useRef, useState, type KeyboardEvent, type Ref } from 'react'
import { CalendarIcon, ChevronDownIcon, ChevronUpIcon, ClockIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  ahoraInputLocal,
  combinarFechaHoraLocal,
  dateLocalAIso,
  formatearFechaHoraTexto,
  hoyIso,
  isoADateLocal,
  parsearFechaHoraTexto,
  separarFechaHoraLocal,
} from '@/lib/fechas'
import { cn } from '@/lib/utils'

const ANIO_INICIO_CALENDARIO = 1900
const START_MONTH = new Date(ANIO_INICIO_CALENDARIO, 0)
const ANIO_FIN_POR_DEFECTO = new Date().getFullYear() + 5

const pad2 = (n: number) => String(n).padStart(2, '0')

const aplicarSeparadoresFechaHora = (siguiente: string, anterior: string): string => {
  const limpio = siguiente.replace(/[^\d/\-:T ]/g, '')
  if (limpio.includes('-')) return limpio.slice(0, 16)
  const escribiendo = limpio.length > anterior.length
  if (!escribiendo) return limpio.slice(0, 16)
  if (/^\d{2}$/.test(limpio) || /^\d{2}\/\d{2}$/.test(limpio)) {
    return `${limpio}/`
  }
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(limpio)) {
    return `${limpio} `
  }
  if (/^\d{2}\/\d{2}\/\d{4} \d{2}$/.test(limpio)) {
    return `${limpio}:`
  }
  return limpio.slice(0, 16)
}

const horaActualLocal = () => ahoraInputLocal().slice(11, 16)

export interface DateTimePickerProps {
  id?: string
  name?: string
  ref?: Ref<HTMLInputElement>
  /** Valor controlado en formato `"YYYY-MM-DDTHH:mm"` o `""`. */
  value: string
  /** Emite siempre `"YYYY-MM-DDTHH:mm"` o `""`. */
  onChange: (value: string) => void
  /** Límite inferior (`"YYYY-MM-DD"` o `"YYYY-MM-DDTHH:mm"`). */
  min?: string
  /** Límite superior (`"YYYY-MM-DD"` o `"YYYY-MM-DDTHH:mm"`). */
  max?: string
  /** Limita la fecha/hora máxima a la actual de forma dinámica (se actualiza al abrir el selector). */
  maxAhora?: boolean
  /** Notifica cuando el texto escrito por el usuario es inválido o vuelve a ser válido. */
  onInvalidoChange?: (invalido: boolean) => void
  placeholder?: string
  disabled?: boolean
  required?: boolean
  clearable?: boolean
  'aria-label'?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
  /** Clases aplicadas al contenedor `InputGroup` (alto, ancho, fondo). */
  className?: string
  /** Alineación del popover respecto al campo. */
  align?: 'start' | 'center' | 'end'
}

/** Campo de fecha y hora editable (`dd/mm/aaaa HH:mm`) con calendario y selector de hora propios. */
export function DateTimePicker({
  id,
  name,
  ref,
  value,
  onChange,
  min,
  max,
  maxAhora = false,
  onInvalidoChange,
  placeholder = 'dd/mm/aaaa hh:mm',
  disabled = false,
  required = false,
  clearable,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  className,
  align = 'start',
}: DateTimePickerProps) {
  const [abierto, setAbierto] = useState(false)
  const [texto, setTexto] = useState(() => formatearFechaHoraTexto(value))
  const [ultimoValorProp, setUltimoValorProp] = useState(value)
  const [textoInvalido, setTextoInvalido] = useState(false)
  const [ahora, setAhora] = useState(ahoraInputLocal)
  const onInvalidoChangeRef = useRef(onInvalidoChange)

  useEffect(() => {
    onInvalidoChangeRef.current = onInvalidoChange
  }, [onInvalidoChange])

  useEffect(() => {
    onInvalidoChangeRef.current?.(textoInvalido)
  }, [textoInvalido])

  if (value !== ultimoValorProp) {
    setUltimoValorProp(value)
    setTexto(formatearFechaHoraTexto(value))
    setTextoInvalido(false)
  }

  const actualizarTextoInvalido = (invalido: boolean) => {
    setTextoInvalido(invalido)
    onInvalidoChangeRef.current?.(invalido)
  }

  const { fecha: fechaIso, hora: horaStr } = separarFechaHoraLocal(value)
  const fechaSeleccionada = isoADateLocal(fechaIso)
  const [horaInicial] = useState(horaActualLocal)
  const [horasNum, minutosNum] = (horaStr || horaInicial).split(':').map(Number)

  const maxPropComparable = max ? (max.length === 10 ? `${max}T23:59` : max) : undefined
  const maxEfectivo = maxAhora
    ? maxPropComparable && maxPropComparable < ahora
      ? maxPropComparable
      : ahora
    : max
  const minFechaStr = min ? min.slice(0, 10) : undefined
  const maxFechaStr = maxEfectivo ? maxEfectivo.slice(0, 10) : undefined
  const minComparable = min ? (min.length === 10 ? `${min}T00:00` : min) : undefined
  const ahoraDeshabilitado = Boolean(
    (minComparable && ahora < minComparable) ||
      (maxPropComparable && ahora > maxPropComparable),
  )

  const minDate = minFechaStr ? isoADateLocal(minFechaStr) : undefined
  const maxDate = maxFechaStr ? isoADateLocal(maxFechaStr) : undefined
  const [mesVisible, setMesVisible] = useState<Date>(() => fechaSeleccionada ?? new Date())

  const puedeLimpiar = clearable ?? !required
  const anioFin = maxDate
    ? Math.max(ANIO_INICIO_CALENDARIO, maxDate.getFullYear())
    : ANIO_FIN_POR_DEFECTO
  const endMonth = maxDate
    ? new Date(anioFin, maxDate.getMonth())
    : new Date(anioFin, 11)
  const startMonth =
    minDate && new Date(minDate.getFullYear(), minDate.getMonth()) <= endMonth
      ? new Date(minDate.getFullYear(), minDate.getMonth())
      : START_MONTH

  const disabledMatchers = [
    ...(minDate ? [{ before: minDate }] : []),
    ...(maxDate ? [{ after: maxDate }] : []),
  ]

  const calcularMesInicial = (): Date => {
    if (fechaSeleccionada) return fechaSeleccionada
    const actual = new Date()
    if (maxDate && actual > maxDate) return maxDate
    if (minDate && actual < minDate) return minDate
    return actual
  }

  const handleOpenChange = (proximoAbierto: boolean) => {
    if (disabled) return
    if (proximoAbierto) {
      setAhora(ahoraInputLocal())
      setMesVisible(calcularMesInicial())
    }
    setAbierto(proximoAbierto)
  }

  const emitir = (nuevoValor: string) => {
    actualizarTextoInvalido(false)
    setTexto(formatearFechaHoraTexto(nuevoValor))
    if (nuevoValor !== value) onChange(nuevoValor)
  }

  const invalidarValorActual = () => {
    actualizarTextoInvalido(true)
    if (value !== '') {
      setUltimoValorProp('')
      onChange('')
    }
  }

  const handleTextoChange = (bruto: string) => {
    const formateado = aplicarSeparadoresFechaHora(bruto, texto)
    setTexto(formateado)
    if (textoInvalido) actualizarTextoInvalido(false)

    if (!formateado.trim()) {
      if (value !== '') onChange('')
      return
    }

    if (formateado.length === 16) {
      const parsed = parsearFechaHoraTexto(formateado)
      if (parsed) {
        const local = isoADateLocal(parsed.slice(0, 10))
        if (local) setMesVisible(local)
        emitir(parsed)
      } else {
        invalidarValorActual()
      }
    }
  }

  const handleBlur = () => {
    const limpio = texto.trim()
    if (!limpio) {
      actualizarTextoInvalido(false)
      if (value !== '') onChange('')
      setTexto('')
      return
    }
    const parsed = parsearFechaHoraTexto(limpio)
    if (parsed) {
      emitir(parsed)
    } else {
      invalidarValorActual()
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === 'ArrowDown' && !abierto) || (e.altKey && e.key === 'ArrowDown')) {
      e.preventDefault()
      handleOpenChange(true)
      return
    }
    if (e.key === 'Enter') {
      const limpio = texto.trim()
      if (!limpio) return
      const parsed = parsearFechaHoraTexto(limpio)
      if (!parsed) {
        e.preventDefault()
        invalidarValorActual()
      } else if (parsed !== value) {
        emitir(parsed)
      }
    }
  }

  const handleSeleccionDia = (dia: Date | undefined) => {
    if (!dia) return
    const nuevaFecha = dateLocalAIso(dia)
    const horaEfectiva = horaStr || horaActualLocal()
    setMesVisible(dia)
    emitir(combinarFechaHoraLocal(nuevaFecha, horaEfectiva))
  }

  const actualizarHora = (nuevasHoras: number, nuevosMinutos: number) => {
    const h = ((nuevasHoras % 24) + 24) % 24
    const m = ((nuevosMinutos % 60) + 60) % 60
    const fechaBase = fechaIso || hoyIso()
    emitir(combinarFechaHoraLocal(fechaBase, `${pad2(h)}:${pad2(m)}`))
  }

  const handleAhora = () => {
    const ahoraActual = ahoraInputLocal()
    setAhora(ahoraActual)
    if (
      (minComparable && ahoraActual < minComparable) ||
      (maxPropComparable && ahoraActual > maxPropComparable)
    ) {
      return
    }
    const fechaHoy = isoADateLocal(ahoraActual.slice(0, 10))
    if (fechaHoy) setMesVisible(fechaHoy)
    emitir(ahoraActual)
    setAbierto(false)
  }

  const handleLimpiar = () => {
    actualizarTextoInvalido(false)
    setTexto('')
    onChange('')
    setAbierto(false)
  }

  return (
    <>
      <Popover open={abierto} onOpenChange={handleOpenChange}>
        <PopoverAnchor asChild>
          <InputGroup className={cn('h-10 bg-card', className)}>
            <InputGroupInput
              ref={ref}
              id={id}
              name={name}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              spellCheck={false}
              placeholder={placeholder}
              disabled={disabled}
              required={required}
              value={texto}
              onChange={(e) => handleTextoChange(e.target.value)}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              aria-label={ariaLabel}
              aria-invalid={ariaInvalid || textoInvalido ? true : undefined}
              aria-describedby={ariaDescribedBy}
              className="min-w-0 pr-0 tabular-nums"
            />
            <InputGroupAddon align="inline-end" className="pr-1.5">
              <PopoverTrigger asChild>
                <InputGroupButton
                  size="icon-xs"
                  disabled={disabled}
                  aria-label="Abrir calendario y selector de hora"
                  aria-expanded={abierto}
                  className="text-muted-foreground hover:text-primary"
                >
                  <CalendarIcon className="size-4" />
                </InputGroupButton>
              </PopoverTrigger>
            </InputGroupAddon>
          </InputGroup>
        </PopoverAnchor>

        <PopoverContent align={align} className="w-auto p-0">
          <Calendar
            mode="single"
            captionLayout="dropdown"
            selected={fechaSeleccionada}
            month={mesVisible}
            onMonthChange={setMesVisible}
            startMonth={startMonth}
            endMonth={endMonth}
            disabled={disabledMatchers.length > 0 ? disabledMatchers : undefined}
            onSelect={handleSeleccionDia}
          />

          {/* Selector de hora propio (sin input type="time" nativo ni Select anidado en Dialog) */}
          <div className="flex items-center justify-between gap-3 border-t bg-muted/25 px-3 py-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
              <ClockIcon className="size-3.5" />
              Hora
            </span>
            <div className="flex items-center gap-1">
              <ControlNumericoTiempo
                label="Hora"
                valor={horasNum}
                maximo={23}
                onChange={(h) => actualizarHora(h, minutosNum)}
              />
              <span aria-hidden="true" className="font-bold text-muted-foreground">
                :
              </span>
              <ControlNumericoTiempo
                label="Minutos"
                valor={minutosNum}
                maximo={59}
                onChange={(m) => actualizarHora(horasNum, m)}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t px-3 py-2">
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="xs"
                disabled={ahoraDeshabilitado}
                onClick={handleAhora}
                className="font-semibold text-primary"
              >
                Ahora
              </Button>
              {puedeLimpiar && value && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={handleLimpiar}
                  className="text-muted-foreground hover:text-destructive"
                >
                  Limpiar
                </Button>
              )}
            </div>
            <Button
              type="button"
              variant="default"
              size="xs"
              onClick={() => setAbierto(false)}
              className="font-semibold"
            >
              Listo
            </Button>
          </div>
        </PopoverContent>
      </Popover>
      {textoInvalido && (
        <p role="alert" className="text-sm font-normal text-destructive">
          Fecha y hora inválida (usá dd/mm/aaaa hh:mm).
        </p>
      )}
    </>
  )
}

function ControlNumericoTiempo({
  label,
  valor,
  maximo,
  onChange,
}: {
  label: string
  valor: number
  maximo: number
  onChange: (nuevoValor: number) => void
}) {
  const [borrador, setBorrador] = useState<string | null>(null)
  const mostrado = borrador ?? pad2(valor)

  const confirmar = (raw: string) => {
    const digitos = raw.replace(/\D/g, '')
    setBorrador(null)
    if (!digitos) return
    const n = Number(digitos)
    if (!Number.isNaN(n)) {
      onChange(Math.min(maximo, Math.max(0, n)))
    }
  }

  return (
    <div className="inline-flex items-center rounded-md border border-input bg-card transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/50">
      <button
        type="button"
        aria-label={`Disminuir ${label.toLowerCase()}`}
        onClick={() => onChange(valor - 1)}
        className="grid size-7 place-items-center rounded-l-md text-muted-foreground transition-colors hover:bg-muted hover:text-primary focus-visible:bg-muted focus-visible:text-primary focus-visible:outline-none"
      >
        <ChevronDownIcon className="size-3.5" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        aria-label={label}
        maxLength={2}
        value={mostrado}
        onFocus={(e) => {
          setBorrador(pad2(valor))
          e.currentTarget.select()
        }}
        onChange={(e) => {
          const digitos = e.target.value.replace(/\D/g, '').slice(0, 2)
          setBorrador(digitos)
          if (digitos.length === 2) {
            const n = Number(digitos)
            if (n >= 0 && n <= maximo) onChange(n)
          }
        }}
        onBlur={(e) => confirmar(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp') {
            e.preventDefault()
            setBorrador(null)
            onChange(valor + 1)
          } else if (e.key === 'ArrowDown') {
            e.preventDefault()
            setBorrador(null)
            onChange(valor - 1)
          } else if (e.key === 'Enter') {
            e.preventDefault()
            confirmar(mostrado)
          }
        }}
        className="h-7 w-7 bg-transparent text-center text-sm font-semibold text-foreground tabular-nums outline-none"
      />
      <button
        type="button"
        aria-label={`Aumentar ${label.toLowerCase()}`}
        onClick={() => onChange(valor + 1)}
        className="grid size-7 place-items-center rounded-r-md text-muted-foreground transition-colors hover:bg-muted hover:text-primary focus-visible:bg-muted focus-visible:text-primary focus-visible:outline-none"
      >
        <ChevronUpIcon className="size-3.5" />
      </button>
    </div>
  )
}
