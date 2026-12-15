import { useRef, useState } from 'react'
import { ChevronRightIcon, ClockIcon, LogOutIcon } from 'lucide-react'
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
import {
  CONDICION_ALTA_POR_VALOR,
  listarAltasInternacionesRequest,
  type PaginatedListOfInternacionAltaResumenDto,
} from '@/features/internaciones'
import { useApiQuery } from '@/hooks/useApiQuery'
import { diasEntre, formatearFechaHora, formatearFechaHoraCorta } from '@/lib/fechas'
import { cn } from '@/lib/utils'
import type { InternacionActivaResumen } from '../hooks/useDashboard'

export type ModoListadoInternaciones = 'estadia' | 'altas'

const PAGE_SIZE_ALTAS_MODAL = 100

const formatearEstadia = (fechaInternacion: string, fechaFin: string): string => {
  const dias = diasEntre(fechaInternacion, fechaFin)
  if (dias === 0) return 'Mismo día'
  return dias === 1 ? '1 día' : `${dias} días`
}

interface InternacionesListadoDialogProps {
  modo: ModoListadoInternaciones | null
  onOpenChange: (abierto: boolean) => void
  internacionesMayorEstadia: ReadonlyArray<InternacionActivaResumen>
  fechaDesdeAltas: string
  diasAltas: number
  refreshVersion: number
}

/**
 * Modal con el listado completo y scrolleable de internaciones activas (ordenadas por mayor estadía)
 * o de altas registradas en los últimos 30 días.
 */
export function InternacionesListadoDialog({
  modo,
  onOpenChange,
  internacionesMayorEstadia,
  fechaDesdeAltas,
  diasAltas,
  refreshVersion,
}: InternacionesListadoDialogProps) {
  const [page, setPage] = useState(1)
  const [reintento, setReintento] = useState(0)
  const scrollRef = useRef<HTMLDivElement>(null)

  const abierto = modo !== null
  const esAltas = modo === 'altas'

  const altasQuery = useApiQuery<PaginatedListOfInternacionAltaResumenDto>(
    listarAltasInternacionesRequest({
      page,
      pageSize: PAGE_SIZE_ALTAS_MODAL,
      fechaDesde: fechaDesdeAltas,
      ascendente: false,
    }),
    { enabled: esAltas, deps: [refreshVersion, reintento] },
  )

  const altas = altasQuery.data?.items ?? []
  const totalAltas = altasQuery.data?.totalCount ?? 0
  const totalPagesAltas = Math.max(1, altasQuery.data?.totalPages ?? 1)
  const cargandoAltasInicial = esAltas && altasQuery.cargando && altasQuery.data === undefined
  const actualizandoAltas = esAltas && altasQuery.cargando && altasQuery.data !== undefined

  const totalMostrado = esAltas ? totalAltas : internacionesMayorEstadia.length

  const manejarCambioApertura = (siguiente: boolean) => {
    if (!siguiente) setPage(1)
    onOpenChange(siguiente)
  }

  const cambiarPagina = (nuevaPagina: number) => {
    setPage(nuevaPagina)
    scrollRef.current?.scrollTo({ top: 0 })
  }

  return (
    <Dialog open={abierto} onOpenChange={manejarCambioApertura}>
      <DialogContent className="flex max-h-[85dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="shrink-0 gap-1 border-b px-4 py-4 pr-12 sm:px-5">
          <DialogTitle className="flex items-start gap-2 text-base leading-snug font-bold text-primary">
            {esAltas ? (
              <LogOutIcon className="mt-0.5 size-4 shrink-0" />
            ) : (
              <ClockIcon className="mt-0.5 size-4 shrink-0" />
            )}
            <span className="min-w-0">
              {esAltas ? `Altas de los últimos ${diasAltas} días` : 'Internaciones activas'}
              {!cargandoAltasInicial && (
                <Badge
                  variant="secondary"
                  className="ml-2 inline-flex bg-primary/10 px-2 py-0 align-middle text-xs font-bold text-primary tabular-nums"
                >
                  {totalMostrado}
                </Badge>
              )}
            </span>
          </DialogTitle>
          <DialogDescription>
            {esAltas
              ? 'Ordenadas desde el egreso más reciente. Hacé clic en una fila para ver el detalle.'
              : 'Ordenadas por mayor tiempo de internación. Hacé clic en una fila para ver el detalle.'}
          </DialogDescription>
        </DialogHeader>

        <div
          ref={scrollRef}
          aria-busy={actualizandoAltas}
          className={cn(
            'min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-2 transition-opacity sm:px-5',
            actualizandoAltas && 'opacity-70',
          )}
        >
          {cargandoAltasInicial ? (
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
          ) : esAltas && altasQuery.error && altas.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
              <p className="text-sm text-destructive">{altasQuery.error}</p>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => setReintento((v) => v + 1)}
              >
                Reintentar
              </Button>
            </div>
          ) : esAltas ? (
            altas.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No se registraron altas en los últimos {diasAltas} días.
              </p>
            ) : (
              <ul className="divide-y divide-border/70">
                {altas.map((item) => {
                  const condicion = CONDICION_ALTA_POR_VALOR[item.condicionAlta]
                  const textoEstadia = formatearEstadia(item.fechaInternacion, item.fechaFin)
                  return (
                    <li key={item.id}>
                      <Link
                        to={`/internaciones/${item.id}?desde=inicio`}
                        onClick={() => manejarCambioApertura(false)}
                        className="group -mx-2 flex min-h-14 items-center gap-2 rounded-lg px-2 py-2 transition-colors hover:bg-muted/40"
                      >
                        <div className="grid min-w-0 flex-1 grid-cols-1 gap-y-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-x-3 sm:gap-y-0.5">
                          <div className="flex min-w-0 items-center gap-1.5 sm:col-start-1 sm:row-start-1">
                            <span className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                              {item.pacienteNombre} {item.pacienteApellido}
                            </span>
                            <Badge
                              variant="secondary"
                              className="shrink-0 bg-primary/10 px-1.5 py-0 text-[11px] font-semibold text-primary"
                            >
                              {item.sector} #{item.numeroCama}
                            </Badge>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 sm:contents">
                            <Badge
                              variant="secondary"
                              className={cn(
                                'shrink-0 px-1.5 py-0 text-[11px] font-semibold sm:col-start-2 sm:row-start-1 sm:justify-self-end',
                                condicion.badgeClass,
                              )}
                            >
                              {condicion.label}
                            </Badge>
                            <span
                              className="shrink-0 text-xs whitespace-nowrap text-muted-foreground tabular-nums sm:col-start-2 sm:row-start-2 sm:justify-self-end sm:text-sm"
                              title={formatearFechaHora(item.fechaFin)}
                            >
                              {formatearFechaHoraCorta(item.fechaFin)} · {textoEstadia}
                            </span>
                          </div>

                          {item.motivosInternacion.length > 0 && (
                            <span className="min-w-0 truncate text-sm text-muted-foreground sm:col-start-1 sm:row-start-2">
                              {item.motivosInternacion.join(' · ')}
                            </span>
                          )}
                        </div>

                        <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )
          ) : internacionesMayorEstadia.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No hay pacientes internados actualmente.
            </p>
          ) : (
            <ul className="divide-y divide-border/70">
              {internacionesMayorEstadia.map((item) => (
                <li key={item.internacionId}>
                  <Link
                    to={`/internaciones/${item.internacionId}?desde=inicio`}
                    onClick={() => manejarCambioApertura(false)}
                    className="group -mx-2 flex min-h-14 items-center justify-between gap-2 rounded-lg px-2 py-2 transition-colors hover:bg-muted/40"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                          {item.nombreCompleto}
                        </span>
                        <Badge
                          variant="secondary"
                          className="shrink-0 bg-primary/10 px-1.5 py-0 text-[11px] font-semibold text-primary"
                        >
                          {item.sector} #{item.numeroCama}
                        </Badge>
                      </div>
                      {item.motivos.length > 0 && (
                        <p className="mt-0.5 truncate text-sm text-muted-foreground">
                          {item.motivos.join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <Badge variant="secondary" className="font-semibold tabular-nums">
                        {item.diasInternado === 0
                          ? 'Ingreso hoy'
                          : item.diasInternado === 1
                            ? '1 día'
                            : `${item.diasInternado} días`}
                      </Badge>
                      <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {esAltas && totalPagesAltas > 1 && (
          <Paginacion
            variante="tabla"
            page={page}
            totalPages={totalPagesAltas}
            totalCount={totalAltas}
            etiquetaSingular="alta"
            etiquetaPlural="altas"
            onPageChange={cambiarPagina}
            disabled={actualizandoAltas}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
