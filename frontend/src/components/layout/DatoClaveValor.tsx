import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface DatoClaveValorProps {
  etiqueta: string
  valor: ReactNode
  className?: string
}

/** Par etiqueta-valor contextualizado para banners y grillas de fichas clínicas. */
export function DatoClaveValor({ etiqueta, valor, className }: DatoClaveValorProps) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <dt className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{etiqueta}</dt>
      <dd className="text-[15px] font-semibold text-foreground tabular-nums">{valor}</dd>
    </div>
  )
}
