import { useEffect, useRef, useState } from 'react'
import { CheckCircle2Icon, ChevronRightIcon, ClipboardListIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  listarPendientesActivosRequest,
  type PaginatedListOfPendienteActivoDto,
} from '@/features/internaciones'
import { useApiQuery } from '@/hooks/useApiQuery'
import { formatearFechaHora, formatearFechaHoraCorta } from '@/lib/fechas'
import { cn } from '@/lib/utils'
import { useFilasVisibles } from '../hooks/useFilasVisibles'
import {
  PendientesListadoDialog,
  type FiltroSectorPendientes,
} from './PendientesListadoDialog'

type FiltroSector = FiltroSectorPendientes

const FILTROS_SECTOR: ReadonlyArray<{ valor: FiltroSector; label: string }> = [
  { valor: 'todos', label: 'Todos' },
  { valor: 'UCO', label: 'UCO' },
  { valor: 'Sala', label: 'Sala' },
]

const ALTURA_FILA_PX = 56
const RESERVA_PIE_PX = 24
const LIMITE_CONSULTA = 30

interface PendientesDashboardPanelProps {
  /** Contador externo (botón "Actualizar" del encabezado) para refrescar el listado. */
  refreshVersion: number
  /** true cuando todo el tablero está atenuado por una recarga global (evita doble opacidad). */
  actualizandoGlobal?: boolean
  onVersionCargada?: (version: number, error: string | null) => void
  className?: string
}

/**
 * Panel de vistazo con los últimos pendientes sin resolver de internaciones activas.
 * Solo lectura: hacer clic en un pendiente abre la pestaña Pendientes de esa internación.
 */
export function PendientesDashboardPanel({
  refreshVersion,
  actualizandoGlobal = false,
  onVersionCargada,
  className,
}: PendientesDashboardPanelProps) {
  const [sector, setSector] = useState<FiltroSector>('todos')
  const [modalAbierto, setModalAbierto] = useState(false)
  const [reintento, setReintento] = useState(0)
  const listaRef = useRef<HTMLDivElement>(null)

  const query = useApiQuery<PaginatedListOfPendienteActivoDto>(
    listarPendientesActivosRequest({
      page: 1,
      pageSize: LIMITE_CONSULTA,
      sector: sector === 'todos' ? undefined : sector,
      realizado: false,
      ascendente: false,
    }),
    { deps: [refreshVersion, reintento] },
  )

  useEffect(() => {
    if (query.cargando) return
    onVersionCargada?.(refreshVersion, query.error)
  }, [query.cargando, query.error, refreshVersion, onVersionCargada])

  const pendientes = query.data?.items ?? []
  const totalCount = query.data?.totalCount ?? 0
  const cargandoInicial = query.cargando && query.data === undefined
  const actualizando = query.cargando && query.data !== undefined

  const cantidadVisible = useFilasVisibles(listaRef, {
    alturaFilaPx: ALTURA_FILA_PX,
    totalItems: totalCount,
    reservaPiePx: RESERVA_PIE_PX,
    minimo: 1,
    fallback: 5,
  })

  const visibles = pendientes.slice(0, cantidadVisible)
  const restantes = Math.max(0, totalCount - visibles.length)

  const atenuarLocal = !actualizandoGlobal && actualizando

  return (
    <Card
      aria-busy={actualizandoGlobal || actualizando}
      className={cn(
        'flex min-h-0 flex-1 flex-col gap-2 overflow-hidden py-3 transition-opacity',
        atenuarLocal && 'pointer-events-none opacity-50 select-none',
        className,
      )}
    >
      <CardHeader className="flex shrink-0 flex-row flex-wrap items-center justify-between gap-2 border-b [.border-b]:pb-2.5">
        <CardTitle className="flex items-center gap-2 text-sm font-bold text-primary">
          <ClipboardListIcon className="size-4 shrink-0" />
          <span>Pendientes</span>
          {!cargandoInicial && (
            <Badge
              variant="secondary"
              className={cn(
                'px-1.5 py-0 text-[11px] font-bold tabular-nums',
                totalCount > 0
                  ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                  : 'bg-muted text-muted-foreground',
              )}
            >
              {totalCount}
            </Badge>
          )}
        </CardTitle>

        <div
          role="group"
          aria-label="Filtrar pendientes por sector"
          className="-my-0.5 inline-flex h-7 shrink-0 items-center gap-0.5 rounded-md border bg-muted p-0.5 text-xs leading-none font-semibold sm:h-6"
        >
          {FILTROS_SECTOR.map((opcion) => {
            const activo = sector === opcion.valor
            return (
              <button
                key={opcion.valor}
                type="button"
                aria-pressed={activo}
                onClick={() => setSector(opcion.valor)}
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
      </CardHeader>

      <CardContent className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div ref={listaRef} className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {cargandoInicial ? (
            <div className="flex flex-col" aria-hidden="true">
              {Array.from({ length: cantidadVisible }, (_, i) => (
                <div
                  key={i}
                  className="flex h-14 items-center border-b border-border/50 last:border-b-0"
                >
                  <div className="h-9 w-full animate-pulse rounded-lg bg-muted/40" />
                </div>
              ))}
            </div>
          ) : query.error && pendientes.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 py-4 text-center">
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
          ) : visibles.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-1.5 py-4 text-center text-muted-foreground">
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
            <>
              <ul className="min-h-0 flex-1 overflow-hidden">
                {visibles.map((item) => (
                  <li
                    key={item.id}
                    className="min-h-14 border-b border-border/70 py-2 last:border-b-0 @[920px]/main:h-14 @[920px]/main:py-0"
                  >
                    <Link
                      to={`/internaciones/${item.internacionId}?tab=pendientes&pendienteId=${item.id}&desde=inicio`}
                      className="group flex min-h-10 items-center gap-2.5 transition-colors hover:bg-muted/35 sm:-mx-2 sm:rounded-lg sm:px-2 @[920px]/main:h-full"
                    >
                      <span
                        aria-hidden="true"
                        className="min-h-8 w-1 shrink-0 self-stretch rounded-full bg-amber-500"
                      />

                      <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:hidden">
                        <span className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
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
                        <p className="truncate text-sm text-muted-foreground" title={item.descripcion}>
                          {item.descripcion}
                        </p>
                      </div>

                      <div className="hidden min-w-0 flex-1 items-center gap-2.5 sm:flex">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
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
                          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <span className="shrink-0 font-medium text-foreground/80">
                              {item.pacienteApellido}, {item.pacienteNombre}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="min-w-0 flex-1 truncate" title={item.descripcion}>
                              {item.descripcion}
                            </span>
                          </div>
                        </div>

                        <span
                          className="shrink-0 text-[11px] text-muted-foreground tabular-nums"
                          title={formatearFechaHora(item.fechaCarga)}
                        >
                          {formatearFechaHoraCorta(item.fechaCarga)}
                        </span>
                      </div>

                      <ChevronRightIcon className="size-3.5 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                    </Link>
                  </li>
                ))}
              </ul>

              {restantes > 0 && (
                <div className="flex h-6 shrink-0 items-end justify-center">
                  <button
                    type="button"
                    onClick={() => setModalAbierto(true)}
                    className="inline-flex items-center gap-0.5 rounded px-2 py-0.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring tabular-nums"
                  >
                    <span>
                      +{restantes} {restantes === 1 ? 'pendiente más' : 'pendientes más'} sin
                      resolver{sector === 'todos' ? '' : ` en ${sector}`}
                    </span>
                    <ChevronRightIcon className="size-3" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </CardContent>

      <PendientesListadoDialog
        open={modalAbierto}
        onOpenChange={setModalAbierto}
        sector={sector}
        onSectorChange={setSector}
        refreshVersion={refreshVersion}
      />
    </Card>
  )
}
