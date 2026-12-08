import { useState, type KeyboardEvent, type Ref } from 'react'
import { CalendarIcon } from 'lucide-react'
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
  dateLocalAIso,
  formatearFechaTexto,
  hoyIso,
  isoADateLocal,
  parsearFechaTexto,
} from '@/lib/fechas'
import { cn } from '@/lib/utils'

const ANIO_INICIO_CALENDARIO = 1900
const START_MONTH = new Date(ANIO_INICIO_CALENDARIO, 0)
const ANIO_FIN_POR_DEFECTO = new Date().getFullYear() + 5

const aplicarSeparadoresFecha = (siguiente: string, anterior: string): string => {
  const limpio = siguiente.replace(/[^\d/-]/g, '')
  if (limpio.includes('-')) return limpio.slice(0, 10)
  const escribiendo = limpio.length > anterior.length
  if (!escribiendo) return limpio.slice(0, 10)
  if (/^\d{2}$/.test(limpio) || /^\d{2}\/\d{2}$/.test(limpio)) {
    return `${limpio}/`
  }
  return limpio.slice(0, 10)
}

export interface DatePickerProps {
  id?: string
  name?: string
  ref?: Ref<HTMLInputElement>
  /** Valor controlado en formato `"YYYY-MM-DD"` o `""`. */
  value: string
  /** Emite siempre `"YYYY-MM-DD"` o `""`. */
  onChange: (value: string) => void
  /** Límite inferior en formato `"YYYY-MM-DD"`. */
  min?: string
  /** Límite superior en formato `"YYYY-MM-DD"`. */
  max?: string
  placeholder?: string
  disabled?: boolean
  required?: boolean
  /** Muestra el botón "Limpiar" en el pie del calendario (por defecto `true` si no es obligatorio). */
  clearable?: boolean
  'aria-label'?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
  /** Clases aplicadas al contenedor `InputGroup` (alto, ancho, fondo). */
  className?: string
  /** Alineación del popover respecto al campo. */
  align?: 'start' | 'center' | 'end'
}

/** Campo de fecha editable (`dd/mm/aaaa`) con calendario desplegable acorde al sistema. */
export function DatePicker({
  id,
  name,
  ref,
  value,
  onChange,
  min,
  max,
  placeholder = 'dd/mm/aaaa',
  disabled = false,
  required = false,
  clearable,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  className,
  align = 'start',
}: DatePickerProps) {
  const [abierto, setAbierto] = useState(false)
  const [texto, setTexto] = useState(() => formatearFechaTexto(value))
  const [ultimoValorProp, setUltimoValorProp] = useState(value)
  const [textoInvalido, setTextoInvalido] = useState(false)

  if (value !== ultimoValorProp) {
    setUltimoValorProp(value)
    setTexto(formatearFechaTexto(value))
    setTextoInvalido(false)
  }

  const fechaSeleccionada = isoADateLocal(value)
  const minDate = min ? isoADateLocal(min) : undefined
  const maxDate = max ? isoADateLocal(max) : undefined
  const [mesVisible, setMesVisible] = useState<Date>(() => fechaSeleccionada ?? new Date())

  const puedeLimpiar = clearable ?? !required
  const [hoy, setHoy] = useState(hoyIso)
  const hoyDeshabilitado = Boolean((min && hoy < min) || (max && hoy > max))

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
      setHoy(hoyIso())
      setMesVisible(calcularMesInicial())
    }
    setAbierto(proximoAbierto)
  }

  const invalidarValorActual = () => {
    setTextoInvalido(true)
    if (value !== '') {
      // Mantiene el texto inválido visible en el input mientras limpia el valor controlado para impedir envíos con la fecha anterior
      setUltimoValorProp('')
      onChange('')
    }
  }

  const handleTextoChange = (bruto: string) => {
    const formateado = aplicarSeparadoresFecha(bruto, texto)
    setTexto(formateado)
    if (textoInvalido) setTextoInvalido(false)

    if (!formateado.trim()) {
      if (value !== '') onChange('')
      return
    }

    // Al escribir o pegar una fecha completa válida, se sincroniza de inmediato
    if (formateado.length === 10) {
      const iso = parsearFechaTexto(formateado)
      if (iso) {
        const local = isoADateLocal(iso)
        if (local) setMesVisible(local)
        setTexto(formatearFechaTexto(iso))
        if (iso !== value) onChange(iso)
      } else {
        invalidarValorActual()
      }
    }
  }

  const handleBlur = () => {
    const limpio = texto.trim()
    if (!limpio) {
      setTextoInvalido(false)
      if (value !== '') onChange('')
      setTexto('')
      return
    }
    const iso = parsearFechaTexto(limpio)
    if (iso) {
      setTextoInvalido(false)
      setTexto(formatearFechaTexto(iso))
      if (iso !== value) onChange(iso)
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
      const iso = parsearFechaTexto(limpio)
      if (!iso) {
        e.preventDefault()
        invalidarValorActual()
      } else if (iso !== value) {
        setTextoInvalido(false)
        setTexto(formatearFechaTexto(iso))
        onChange(iso)
      }
    }
  }

  const handleSeleccionDia = (dia: Date | undefined) => {
    if (!dia) return
    const iso = dateLocalAIso(dia)
    setTextoInvalido(false)
    setTexto(formatearFechaTexto(iso))
    setMesVisible(dia)
    onChange(iso)
    setAbierto(false)
  }

  const handleHoy = () => {
    const hoyActual = hoyIso()
    setHoy(hoyActual)
    const fechaHoy = isoADateLocal(hoyActual)
    if (!fechaHoy || (min && hoyActual < min) || (max && hoyActual > max)) return
    setTextoInvalido(false)
    setTexto(formatearFechaTexto(hoyActual))
    setMesVisible(fechaHoy)
    onChange(hoyActual)
    setAbierto(false)
  }

  const handleLimpiar = () => {
    setTextoInvalido(false)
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
                  aria-label="Abrir calendario"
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
          <div className="flex items-center justify-between gap-2 border-t px-3 py-2">
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={hoyDeshabilitado}
              onClick={handleHoy}
              className="font-semibold text-primary"
            >
              Hoy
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
        </PopoverContent>
      </Popover>
      {textoInvalido && (
        <p role="alert" className="text-sm font-normal text-destructive">
          Fecha inválida (usá dd/mm/aaaa).
        </p>
      )}
    </>
  )
}
