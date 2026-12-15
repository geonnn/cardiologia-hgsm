import { useRef, useState } from 'react'
import { CheckCircle2Icon, ChevronRightIcon, ClipboardListIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Paginacion } from '@/components/layout'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { Sector } from '@/features/camas'
import {
  listarPendientesActivosRequest,
  type PaginatedListOfPendienteActivoDto,
} from '@/features/internaciones'
import { useApiQuery } from '@/hooks/useApiQuery'
import { formatearFechaHora, formatearFechaHoraCorta } from '@/lib/fechas'
import { cn } from '@/lib/utils'

export type FiltroSectorPendientes = 'todos' | Sector

const FILTROS_SECTOR: ReadonlyArray<{ valor: FiltroSectorPendientes; label: string }> = [
  { valor: 'todos', label: 'Todos' },
  { valor: 'UCO', label: 'UCO' },
  { valor: 'Sala', label: 'Sala' },
]

const PAGE_SIZE_MODAL = 100

interface PendientesListadoDialogProps {
  open: boolean
  onOpenChange: (abierto: boolean) => void
  sector: FiltroSectorPendientes
  onSectorChange: (sector: FiltroSectorPendientes) => void
  refreshVersion: number
}

/**
 * Modal con el listado completo y scrolleable de pendientes sin resolver de internaciones activas.
 * Comparte el filtro por sector con el panel del tablero.
 */
export function PendientesListadoDialog({
  open,
  onOpenChange,
  sector,
  onSectorChange,
  refreshVersion,
}: PendientesListadoDialogProps) {
  const [page, setPage] = useState(1)
  const [reintento, setReintento] = useState(0)
  const scrollRef = useRef<HTMLDivElement>(null)

  const query = useApiQuery<PaginatedListOfPendienteActivoDto>(
    listarPendientesActivosRequest({
      page,
      pageSize: PAGE_SIZE_MODAL,
      sector: sector === 'todos' ? undefined : sector,
      realizado: false,
      ascendente: false,
    }),
    { enabled: open, deps: [refreshVersion, reintento] },
  )

  const pendientes = query.data?.items ?? []
  const totalCount = query.data?.totalCount ?? 0
  const totalPages = Math.max(1, query.data?.totalPages ?? 1)
  const cargandoInicial = open && query.cargando && query.data === undefined
  const actualizando = open && query.cargando && query.data !== undefined

  const manejarCambioApertura = (siguiente: boolean) => {
    if (!siguiente) setPage(1)
    onOpenChange(siguiente)
  }

  const cambiarSector = (nuevoSector: FiltroSectorPendientes) => {
    setPage(1)
    onSectorChange(nuevoSector)
    scrollRef.current?.scrollTo({ top: 0 })
  }

  const cambiarPagina = (nuevaPagina: number) => {
    setPage(nuevaPagina)
    scrollRef.current?.scrollTo({ top: 0 })
  }

  return (
    <Dialog open={open} onOpenChange={manejarCambioApertura}>
      <DialogContent className="flex max-h-[85dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="shrink-0 gap-1.5 border-b px-4 py-4 pr-12 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <DialogTitle className="flex items-start gap-2 text-base leading-snug font-bold text-primary">
              <ClipboardListIcon className="mt-0.5 size-4 shrink-0" />
              <span className="min-w-0">
                Pendientes sin resolver
                {!cargandoInicial && (
                  <Badge
                    variant="secondary"
                    className={cn(
                      'ml-2 inline-flex px-2 py-0 align-middle text-xs font-bold tabular-nums',
                      totalCount > 0
                        ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {totalCount}
                  </Badge>
                )}
              </span>
            </DialogTitle>

            <div
              role="group"
              aria-label="Filtrar pendientes del listado por sector"
              className="inline-flex h-7 shrink-0 items-center gap-0.5 rounded-md border bg-muted p-0.5 text-xs leading-none font-semibold sm:h-6"
            >
              {FILTROS_SECTOR.map((opcion) => {
                const activo = sector === opcion.valor
                return (
                  <button
                    key={opcion.valor}
                    type="button"
                    aria-pressed={activo}
                    onClick={() => cambiarSector(opcion.valor)}
                    className={cn(
                      'inline-flex h-full items-center rounded-sm px-2 transition-colors',
                      activo
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {opcion.label}
                  </button>
                )
              })}
            </div>
          </div>

          <DialogDescription>
            De internaciones activas, ordenados desde el más reciente. Hacé clic en una fila para
            abrir los pendientes de esa internación.
          </DialogDescription>
        </DialogHeader>

        <div
          ref={scrollRef}
          aria-busy={actualizando}
          className={cn(
            'min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-2 transition-opacity sm:px-5',
            actualizando && 'opacity-70',
          )}
        >
          {cargandoInicial ? (
            <div className="flex flex-col" aria-hidden="true">
              {Array.from({ length: 6 }, (_, i) => (
                <div
                  key={i}
                  className="flex h-14 items-center border-b border-border/50 last:border-b-0"
                >
                  <div className="h-9 w-full animate-pulse rounded-lg bg-muted/40" />
                </div>
              ))}
            </div>
          ) : query.error && pendientes.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
              <p className="text-sm text-destructive">{query.error}</p>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => setReintento((v) => v + 1)}
              >
                Reintentar
              </Button>
            </div>
          ) : pendientes.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-1.5 py-10 text-center text-muted-foreground">
              <CheckCircle2Icon className="size-6 text-emerald-600/80 dark:text-emerald-400/80" />
              <p className="text-sm font-medium text-foreground/80">
                {sector === 'todos'
                  ? 'No hay pendientes sin resolver'
                  : `No hay pendientes sin resolver en ${sector}`}
              </p>
              <p className="text-sm">
                Todas las tareas registradas en internaciones activas están al día.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border/70">
              {pendientes.map((item) => (
                <li key={item.id}>
                  <Link
                    to={`/internaciones/${item.internacionId}?tab=pendientes&pendienteId=${item.id}&desde=inicio`}
                    onClick={() => manejarCambioApertura(false)}
                    className="group -mx-2 flex min-h-14 items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-muted/40"
                  >
                    <span
                      aria-hidden="true"
                      className="min-h-9 w-1 shrink-0 self-stretch rounded-full bg-amber-500"
                    />

                    <div className="flex min-w-0 flex-1 flex-col gap-1 sm:hidden">
                      <span className="text-sm font-semibold break-words text-foreground group-hover:text-primary">
                        {item.titulo}
                      </span>
                      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <Badge
                            variant="secondary"
                            className="shrink-0 bg-primary/10 px-1.5 py-0 text-[11px] font-semibold text-primary"
                          >
                            {item.sector} #{item.numeroCama}
                          </Badge>
                          <span className="min-w-0 truncate font-medium text-foreground/80">
                            {item.pacienteApellido}, {item.pacienteNombre}
                          </span>
                        </div>
                        <span
                          className="shrink-0 whitespace-nowrap tabular-nums"
                          title={formatearFechaHora(item.fechaCarga)}
                        >
                          {formatearFechaHoraCorta(item.fechaCarga)}
                        </span>
                      </div>
                      <p className="text-sm break-words text-muted-foreground">
                        {item.descripcion}
                      </p>
                    </div>

                    <div className="hidden min-w-0 flex-1 items-center gap-2.5 sm:flex">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                            {item.titulo}
                          </span>
                          <Badge
                            variant="secondary"
                            className="shrink-0 bg-primary/10 px-1.5 py-0 text-[11px] font-semibold text-primary"
                          >
                            {item.sector} #{item.numeroCama}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          <span className="font-medium text-foreground/80">
                            {item.pacienteApellido}, {item.pacienteNombre}
                          </span>{' '}
                          <span aria-hidden="true">·</span> {item.descripcion}
                        </p>
                      </div>

                      <span
                        className="shrink-0 text-xs whitespace-nowrap text-muted-foreground tabular-nums"
                        title={formatearFechaHora(item.fechaCarga)}
                      >
                        {formatearFechaHoraCorta(item.fechaCarga)}
                      </span>
                    </div>

                    <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {totalPages > 1 && (
          <Paginacion
            variante="tabla"
            page={page}
            totalPages={totalPages}
            totalCount={totalCount}
            etiquetaSingular="pendiente"
            etiquetaPlural="pendientes"
            onPageChange={cambiarPagina}
            disabled={actualizando}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
