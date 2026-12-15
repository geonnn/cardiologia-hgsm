import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface PaginacionProps {
  page: number
  totalPages: number
  totalCount: number
  etiquetaSingular: string
  etiquetaPlural: string
  onPageChange: (page: number) => void
  disabled?: boolean
  /** `'tabla'`: pie integrado con borde superior; `'card'`: barra independiente redondeada. */
  variante?: 'tabla' | 'card'
  className?: string
}

/** Barra de paginación con navegación a primera, anterior, siguiente y última página. */
export function Paginacion({
  page,
  totalPages,
  totalCount,
  etiquetaSingular,
  etiquetaPlural,
  onPageChange,
  disabled = false,
  variante = 'card',
  className,
}: PaginacionProps) {
  return (
    <div
      className={cn(
        '@container flex shrink-0 flex-col items-center gap-2 text-center text-sm text-muted-foreground @[480px]:flex-row @[480px]:justify-between @[480px]:text-left',
        variante === 'tabla'
          ? 'border-t bg-muted/40 px-3 py-2.5'
          : 'rounded-lg border bg-card px-4 py-3',
        className,
      )}
    >
      <span className="tabular-nums">
        Total: <strong className="text-foreground">{totalCount}</strong>{' '}
        {totalCount === 1 ? etiquetaSingular : etiquetaPlural} (Página {page} de {totalPages})
      </span>
      <div className="flex items-center justify-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(1)}
          aria-label="Ir a la primera página"
          title="Primera página"
        >
          <ChevronsLeftIcon className="size-4" />
          <span className="hidden @[700px]:inline">Primera</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          aria-label="Ir a la página anterior"
          title="Página anterior"
        >
          <ChevronLeftIcon className="size-4" />
          <span>Anterior</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          aria-label="Ir a la página siguiente"
          title="Página siguiente"
        >
          <span>Siguiente</span>
          <ChevronRightIcon className="size-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || page >= totalPages}
          onClick={() => onPageChange(totalPages)}
          aria-label="Ir a la última página"
          title="Última página"
        >
          <span className="hidden @[700px]:inline">Última</span>
          <ChevronsRightIcon className="size-4" />
        </Button>
      </div>
    </div>
  )
}
