import { useLayoutEffect, useRef, useState } from 'react'
import { TriangleAlertIcon } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { formatearFecha, haceDias } from '@/lib/fechas'
import { cn } from '@/lib/utils'
import type { PacienteInternado, Sector } from '../types'
import { resumirMotivos, textoDiasInternacion } from '../utils'

const CHIP_MOTIVO_CLASS =
  'inline-flex items-center rounded-md border border-estado-ocupada-ink/15 bg-estado-ocupada/55 px-2.5 py-0.5 text-sm font-semibold text-estado-ocupada-ink'
const CHIP_MAS_CLASS = 'inline-flex shrink-0 items-center rounded-md bg-estado-ocupada-ink px-2.5 py-0.5 text-sm font-bold text-white'
const MARGEN_SEGURIDAD_PX = 4

interface MotivosResumenProps {
  motivos: ReadonlyArray<string>
}

/**
 * Muestra tantos motivos completos como entren en una sola fila (sin abreviar con "…").
 * Si no entran todos, agrega "+X" y ajusta la cantidad para que ningún motivo quede cortado.
 */
function MotivosResumen({ motivos }: MotivosResumenProps) {
  const contenedorRef = useRef<HTMLDivElement>(null)
  const medidorRef = useRef<HTMLDivElement>(null)
  const [cantidadVisible, setCantidadVisible] = useState(1)

  const totalMotivos = motivos.length

  useLayoutEffect(() => {
    if (totalMotivos < 2) return
    const contenedor = contenedorRef.current
    const medidor = medidorRef.current
    if (!contenedor || !medidor) return

    const medir = () => {
      const anchoDisponible = Math.floor(contenedor.getBoundingClientRect().width)
      if (anchoDisponible <= 0) return

      const gap = parseFloat(getComputedStyle(medidor).columnGap) || 6
      const chips = Array.from(medidor.querySelectorAll<HTMLElement>('[data-medidor-motivo]'))
      if (chips.length === 0) return

      const anchos = chips.map((chip) => Math.ceil(chip.getBoundingClientRect().width))
      const chipMas = medidor.querySelector<HTMLElement>('[data-medidor-mas]')
      const anchoMas = chipMas ? Math.ceil(chipMas.getBoundingClientRect().width) : 0
      const limite = anchoDisponible - MARGEN_SEGURIDAD_PX

      // Si entran todos completos sin necesidad de "+X"
      const anchoTodos = anchos.reduce((acc, w) => acc + w, 0) + gap * (anchos.length - 1)
      if (anchoTodos <= limite) {
        setCantidadVisible(anchos.length)
        return
      }

      // Si se necesita "+X", mostrar tantos motivos completos como entren junto al "+X" (mínimo 1)
      let mejor = 1
      let acumulado = 0
      for (let i = 0; i < anchos.length - 1; i++) {
        acumulado += anchos[i]
        const anchoConMas = acumulado + gap * (i + 1) + anchoMas
        if (anchoConMas <= limite) {
          mejor = i + 1
        } else {
          break
        }
      }
      setCantidadVisible(mejor)
    }

    medir()
    const observer = new ResizeObserver(medir)
    observer.observe(contenedor)

    let activo = true
    void document.fonts?.ready.then(() => {
      if (activo) medir()
    })

    return () => {
      activo = false
      observer.disconnect()
    }
  }, [motivos, totalMotivos])

  if (totalMotivos === 0) return null

  const { visibles, ocultos } = resumirMotivos(motivos, totalMotivos >= 2 ? Math.min(cantidadVisible, totalMotivos) : 1)
  const variosVisibles = visibles.length >= 2

  return (
    <div ref={contenedorRef} className="relative border-t border-black/10 pt-2">
      {totalMotivos >= 2 && (
        <div
          aria-hidden="true"
          className="pointer-events-none invisible absolute inset-x-0 top-2 overflow-hidden"
        >
          <div ref={medidorRef} className="flex w-max flex-nowrap items-center gap-1.5">
            {motivos.map((motivo) => (
              <span
                key={motivo}
                data-medidor-motivo=""
                className={cn(CHIP_MOTIVO_CLASS, 'shrink-0 whitespace-nowrap')}
              >
                {motivo}
              </span>
            ))}
            <span data-medidor-mas="" className={CHIP_MAS_CLASS}>
              +{totalMotivos - 1}
            </span>
          </div>
        </div>
      )}

      <div className="flex flex-nowrap items-center gap-1.5">
        {visibles.map((motivo) =>
          variosVisibles ? (
            <span key={motivo} className={cn(CHIP_MOTIVO_CLASS, 'shrink-0 whitespace-nowrap')}>
              {motivo}
            </span>
          ) : (
            <span key={motivo} title={motivo} className={cn(CHIP_MOTIVO_CLASS, 'min-w-0')}>
              <span className="truncate">{motivo}</span>
            </span>
          ),
        )}

        {ocultos.length > 0 && (
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                title={ocultos.join(' · ')}
                aria-label={`Ver ${ocultos.length} ${ocultos.length === 1 ? 'motivo adicional' : 'motivos adicionales'}: ${ocultos.join(', ')}`}
                className={cn(
                  CHIP_MAS_CLASS,
                  'relative z-10 transition-opacity hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                )}
              >
                +{ocultos.length}
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" side="top" className="w-64 gap-2 p-3">
              <p className="text-sm font-bold text-primary">
                {ocultos.length === 1 ? 'Otro motivo de internación' : 'Otros motivos de internación'}
              </p>
              <ul className="flex flex-wrap gap-1.5">
                {ocultos.map((motivo) => (
                  <li key={motivo} className={cn(CHIP_MOTIVO_CLASS, 'max-w-full')}>
                    {motivo}
                  </li>
                ))}
              </ul>
            </PopoverContent>
          </Popover>
        )}
      </div>
    </div>
  )
}

interface PacienteResumenProps {
  paciente: PacienteInternado
  sectorCama: Sector
}

export function PacienteResumen({ paciente, sectorCama }: PacienteResumenProps) {
  const { nombreCompleto, dni, edad, sexo, manejo, diasInternado, motivosInternacion } = paciente
  const difiereManejo = manejo !== sectorCama

  return (
    <div className="mt-auto flex flex-col gap-2.5 rounded-xl bg-white/80 p-3 text-foreground shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]">
      {difiereManejo && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-primary px-2.5 py-1.5 text-sm font-bold text-primary-foreground">
          <span className="inline-flex items-center gap-1.5">
            <TriangleAlertIcon
              className="size-4 shrink-0 text-estado-aislamiento"
              aria-hidden="true"
            />
            Manejo {manejo}
          </span>
          <span className="rounded bg-white/15 px-2 py-0.5 text-sm font-semibold">
            en {sectorCama}
          </span>
        </div>
      )}

      <div className="space-y-1.5">
        <p className="text-lg leading-snug font-bold text-foreground">
          {nombreCompleto}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center rounded-md border border-primary/20 bg-primary/10 px-2 py-0.5 text-sm font-semibold tabular-nums text-primary">
            {dni}
          </span>
          <span className="inline-flex items-center rounded-md border border-primary/20 bg-primary/10 px-2 py-0.5 text-sm font-semibold tabular-nums text-primary">
            Edad {edad}
          </span>
          <span
            className={cn(
              "inline-flex items-center rounded-md border px-2 py-0.5 text-sm font-semibold",
              sexo === "Femenino"
                ? "border-rose-200/80 bg-rose-100 text-rose-800"
                : "border-sky-200/80 bg-sky-100 text-sky-800",
            )}
          >
            {sexo.charAt(0)}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5 font-medium">
          Ingreso: {formatearFecha(haceDias(diasInternado))}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-estado-ocupada/70 px-2.5 py-0.5 font-bold text-estado-ocupada-ink">
          {textoDiasInternacion(diasInternado)}
        </span>
      </div>

      <MotivosResumen motivos={motivosInternacion} />
    </div>
  );
}
