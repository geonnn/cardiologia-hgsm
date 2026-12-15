import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'
import { ESTADO_CONFIG, ESTADOS } from '../constants'
import type { FiltroEstado } from '../types'
import { EstadoDot } from './EstadoDot'

interface EstadoFilterProps {
  value: FiltroEstado
  onChange: (filtro: FiltroEstado) => void
  conteos: Record<FiltroEstado, number>
  /** `chips`: fila horizontal con scroll (mobile). `list`: columna (sidebar). */
  variant?: 'chips' | 'list'
  className?: string
}

const OPCIONES: ReadonlyArray<FiltroEstado> = ['todos', ...ESTADOS]

const ANCHOS_CHIPS: Record<FiltroEstado, string> = {
  todos: 'w-20',
  ocupada: 'w-28',
  disponible: 'w-32',
  aislamiento: 'w-36',
  deshabilitada: 'w-36',
}

export function EstadoFilter({ value, onChange, conteos, variant = 'chips', className }: EstadoFilterProps) {
  const esLista = variant === 'list'

  return (
    <ToggleGroup
      type="single"
      variant="outline"
      orientation={esLista ? 'vertical' : 'horizontal'}
      aria-label="Filtrar por estado"
      value={value}
      // Radix permite deseleccionar (valor vacío): en ese caso se mantiene el filtro actual
      onValueChange={(v) => v && onChange(v as FiltroEstado)}
      className={cn(
        esLista
          ? 'w-full'
          : 'w-full flex-wrap justify-start pt-3 pb-1',
        className,
      )}
    >
      {OPCIONES.map((op) => (
        <ToggleGroupItem
          key={op}
          value={op}
          className={cn(
            'border-[1.5px] bg-card font-semibold',
            'data-[state=on]:border-primary data-[state=on]:bg-card data-[state=on]:shadow-[inset_0_0_0_1px_var(--primary)]',
            esLista
              ? 'h-11 w-full justify-start gap-2 rounded-xl px-3.5'
              : 'h-9 gap-1.5 rounded-full px-3 text-sm',
          )}
        >
          {op !== 'todos' && <EstadoDot estado={op} />}
          {op === 'todos' ? 'Todas' : ESTADO_CONFIG[op].label}
          <span className={cn('font-extrabold', esLista && 'ml-auto')}>{conteos[op]}</span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

/** Relleno de los filtros por estado mientras se cargan los conteos iniciales. */
export function EstadoFilterSkeleton({
  variant = 'chips',
  className,
}: {
  variant?: 'chips' | 'list'
  className?: string
}) {
  const esLista = variant === 'list'

  return (
    <div
      aria-hidden="true"
      className={cn(
        'flex w-full gap-2',
        esLista ? 'flex-col' : 'flex-wrap items-center justify-start pt-3 pb-1',
        className,
      )}
    >
      {OPCIONES.map((op) => (
        <div
          key={op}
          className={cn(
            'animate-pulse bg-muted',
            esLista ? 'h-11 w-full rounded-xl' : cn('h-9 rounded-full', ANCHOS_CHIPS[op]),
          )}
        />
      ))}
    </div>
  )
}
