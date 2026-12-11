import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { InternacionDetalle } from '../api/internacionesApi'
import { ManejoBadge } from './ManejoBadge'

interface PanelInternacionActivaProps {
  internacion: Pick<InternacionDetalle, 'manejo' | 'cama' | 'aislamiento' | 'camaAislamiento'>
  accion: ReactNode
  className?: string
}

/** Panel derecho de estado para una internación activa (cama, manejo, aislamiento y acción principal). */
export function PanelInternacionActiva({
  internacion,
  accion,
  className,
}: PanelInternacionActivaProps) {
  const camaDescripcion = `${internacion.cama.sector} #${internacion.cama.numeroCama}`
  const camaAislamientoDescripcion = internacion.camaAislamiento
    ? `${internacion.camaAislamiento.sector} #${internacion.camaAislamiento.numeroCama}`
    : undefined

  const partesAislamiento = [
    internacion.aislamiento ? `Aislamiento: ${internacion.aislamiento}` : null,
    camaAislamientoDescripcion ? `Bloquea ${camaAislamientoDescripcion}` : null,
  ].filter(Boolean)
  const textoAislamiento = partesAislamiento.length > 0 ? partesAislamiento.join(' · ') : null

  return (
    <div
      className={cn(
        'flex w-full shrink-0 flex-col gap-3 rounded-[10px] border border-blue-100 bg-blue-50 px-[18px] py-4 dark:border-primary/25 dark:bg-primary/10 @[840px]/main:w-[320px] @[1040px]/main:w-[360px]',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold tracking-wide text-primary uppercase">
          Internación activa
        </p>
        <ManejoBadge
          manejo={internacion.manejo}
          sectorCama={internacion.cama.sector}
          estaActiva
          size="sm"
        />
      </div>

      <p className="text-lg font-extrabold tracking-tight text-primary">
        Cama {camaDescripcion}
      </p>

      {textoAislamiento && (
        <Badge
          variant="warning"
          size="sm"
          className="h-auto w-full justify-start gap-1.5 rounded-xl px-2.5 py-1.5 text-left leading-snug whitespace-normal"
        >
          <span className="break-words">{textoAislamiento}</span>
        </Badge>
      )}

      {accion}
    </div>
  )
}
