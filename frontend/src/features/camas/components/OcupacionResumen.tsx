import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { Sector } from '../types'

interface OcupacionResumenProps {
  sector: Sector
  ocupadas: number
  habilitadas: number
  deshabilitadas: number
  total: number
}

export function OcupacionResumen({
  sector,
  ocupadas,
  habilitadas,
  deshabilitadas,
  total,
}: OcupacionResumenProps) {
  const porcentaje = habilitadas > 0 ? Math.round((ocupadas / habilitadas) * 100) : 0

  return (
    <Card size="sm" className="ring-border">
      <CardContent className="flex flex-col gap-1 text-sm">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-bold text-foreground">Ocupación {sector}</span>
          <span
            className={cn(
              'font-extrabold tabular-nums',
              porcentaje >= 85 ? 'text-brand' : 'text-primary',
            )}
          >
            {porcentaje}%
          </span>
        </div>
        <p className="text-foreground tabular-nums">
          {ocupadas} de {habilitadas} habilitadas
        </p>
        {deshabilitadas > 0 && (
          <p className="text-muted-foreground tabular-nums">
            {deshabilitadas} {deshabilitadas === 1 ? 'deshabilitada' : 'deshabilitadas'} ({total}{' '}
            en total)
          </p>
        )}
      </CardContent>
    </Card>
  )
}
