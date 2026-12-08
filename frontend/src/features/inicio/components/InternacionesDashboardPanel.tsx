import { useRef, useState } from 'react'
import { ChevronRightIcon, ClockIcon, LogOutIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  CONDICION_ALTA_POR_VALOR,
  listarAltasInternacionesRequest,
  type PaginatedListOfInternacionAltaResumenDto,
} from '@/features/internaciones'
import { useApiQuery } from '@/hooks/useApiQuery'
import { diasEntre, formatearFechaHora, formatearFechaHoraCorta } from '@/lib/fechas'
import { cn } from '@/lib/utils'
import type { InternacionActivaResumen } from '../hooks/useDashboard'
import { useFilasVisibles } from '../hooks/useFilasVisibles'

type TabInternaciones = 'estadia' | 'altas'

const TABS: ReadonlyArray<{ valor: TabInternaciones; label: string }> = [
  { valor: 'estadia', label: 'Mayor estadía' },
  { valor: 'altas', label: 'Altas recientes' },
]

const ALTURA_FILA_PX = 56
const RESERVA_PIE_ESTADIA_PX = 24
const LIMITE_ALTAS = 30

const formatearEstadia = (fechaInternacion: string, fechaFin: string): string => {
  const dias = diasEntre(fechaInternacion, fechaFin)
  if (dias === 0) return 'Mismo día'
  return dias === 1 ? '1 día' : `${dias} días`
}

interface InternacionesDashboardPanelProps {
  internacionesMayorEstadia: ReadonlyArray<InternacionActivaResumen>
  cargandoCamasInicial: boolean
  actualizandoCamas: boolean
  errorCamas: string | null
  onReintentarCamas: () => void
  /** Contador externo (botón "Actualizar" del encabezado) para refrescar las altas. */
  refreshVersion: number
  className?: string
}

/**
 * Panel unificado de internaciones del dashboard con pestañas:
 * - "Mayor estadía": internaciones activas ordenadas por días de internación.
 * - "Altas recientes": últimos egresos registrados en orden cronológico descendente.
 */
export function InternacionesDashboardPanel({
  internacionesMayorEstadia,
  cargandoCamasInicial,
  actualizandoCamas,
  errorCamas,
  onReintentarCamas,
  refreshVersion,
  className,
}: InternacionesDashboardPanelProps) {
  const [tab, setTab] = useState<TabInternaciones>('estadia')
  const [reintentoAltas, setReintentoAltas] = useState(0)
  const listaRef = useRef<HTMLDivElement>(null)

  const altasQuery = useApiQuery<PaginatedListOfInternacionAltaResumenDto>(
    listarAltasInternacionesRequest({
      page: 1,
      pageSize: LIMITE_ALTAS,
      ascendente: false,
    }),
    { deps: [refreshVersion, reintentoAltas] },
  )

  const altas = altasQuery.data?.items ?? []
  const cargandoAltasInicial = altasQuery.cargando && altasQuery.data === undefined
  const actualizandoAltas = altasQuery.cargando && altasQuery.data !== undefined

  const cargandoInicial = tab === 'estadia' ? cargandoCamasInicial : cargandoAltasInicial
  const actualizando = tab === 'estadia' ? actualizandoCamas : actualizandoAltas
  const errorTab =
    tab === 'estadia'
      ? internacionesMayorEstadia.length === 0
        ? errorCamas
        : null
      : altas.length === 0
        ? altasQuery.error
        : null
  const reintentarTab =
    tab === 'estadia' ? onReintentarCamas : () => setReintentoAltas((v) => v + 1)

  const cantidadVisible = useFilasVisibles(listaRef, {
    alturaFilaPx: ALTURA_FILA_PX,
    totalItems: tab === 'estadia' ? internacionesMayorEstadia.length : altas.length,
    reservaPiePx: tab === 'estadia' ? RESERVA_PIE_ESTADIA_PX : 0,
    minimo: 1,
    fallback: 4,
  })

  const estadiaVisibles = internacionesMayorEstadia.slice(0, cantidadVisible)
  const estadiaRestantes = Math.max(0, internacionesMayorEstadia.length - estadiaVisibles.length)
  const altasVisibles = altas.slice(0, cantidadVisible)

  const panelId = 'inicio-internaciones-tabpanel'

  return (
    <Card
      aria-busy={actualizando}
      className={cn(
        'flex min-h-0 flex-1 flex-col gap-2 overflow-hidden py-3 transition-opacity',
        actualizando && 'opacity-70',
        className,
      )}
    >
      <CardHeader className="flex shrink-0 flex-row flex-wrap items-center justify-between gap-2 border-b [.border-b]:pb-2.5">
        <CardTitle className="flex items-center gap-2 text-sm font-bold text-primary">
          {tab === 'estadia' ? (
            <ClockIcon className="size-4 shrink-0" />
          ) : (
            <LogOutIcon className="size-4 shrink-0" />
          )}
          <span>Internaciones</span>
        </CardTitle>

        <div
          role="tablist"
          aria-label="Vistas de internaciones"
          className="-my-0.5 inline-flex h-6 shrink-0 items-center gap-0.5 rounded-md border bg-muted p-0.5 text-xs leading-none font-semibold"
        >
          {TABS.map((opcion) => {
            const activo = tab === opcion.valor
            return (
              <button
                key={opcion.valor}
                id={`inicio-internaciones-tab-${opcion.valor}`}
                type="button"
                role="tab"
                aria-selected={activo}
                aria-controls={panelId}
                onClick={() => setTab(opcion.valor)}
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
        <div
          ref={listaRef}
          id={panelId}
          role="tabpanel"
          aria-labelledby={`inicio-internaciones-tab-${tab}`}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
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
          ) : errorTab ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 py-4 text-center">
              <p className="text-sm text-destructive">{errorTab}</p>
              <Button type="button" variant="outline" size="xs" onClick={reintentarTab}>
                Reintentar
              </Button>
            </div>
          ) : tab === 'estadia' ? (
            estadiaVisibles.length === 0 ? (
              <p className="flex flex-1 items-center justify-center py-4 text-center text-sm text-muted-foreground">
                No hay pacientes internados actualmente.
              </p>
            ) : (
              <>
                <ul className="min-h-0 flex-1 overflow-hidden">
                  {estadiaVisibles.map((item) => (
                    <li
                      key={item.internacionId}
                      className="h-14 border-b border-border/70 last:border-b-0"
                    >
                      <Link
                        to={`/internaciones/${item.internacionId}?desde=inicio`}
                        className="group flex h-full items-center justify-between gap-2 transition-colors hover:bg-muted/35 sm:-mx-2 sm:rounded-lg sm:px-2"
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
                            <p className="truncate text-sm text-muted-foreground">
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
                          <ChevronRightIcon className="size-3.5 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>

                {estadiaRestantes > 0 && (
                  <p className="flex h-6 shrink-0 items-end justify-center text-[11px] font-medium text-muted-foreground tabular-nums">
                    +{estadiaRestantes}{' '}
                    {estadiaRestantes === 1
                      ? 'internación activa más'
                      : 'internaciones activas más'}
                  </p>
                )}
              </>
            )
          ) : altasVisibles.length === 0 ? (
            <p className="flex flex-1 items-center justify-center py-4 text-center text-sm text-muted-foreground">
              Todavía no hay altas registradas.
            </p>
          ) : (
            <ul className="min-h-0 flex-1 overflow-hidden">
              {altasVisibles.map((item) => {
                const condicion = CONDICION_ALTA_POR_VALOR[item.condicionAlta]
                const textoEstadia = formatearEstadia(item.fechaInternacion, item.fechaFin)
                return (
                  <li
                    key={item.id}
                    className="h-14 border-b border-border/70 last:border-b-0"
                  >
                    <Link
                      to={`/internaciones/${item.id}?desde=inicio`}
                      className="group flex h-full items-center gap-2 transition-colors hover:bg-muted/35 sm:-mx-2 sm:rounded-lg sm:px-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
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
                          <Badge
                            variant="secondary"
                            className={cn(
                              'shrink-0 px-1.5 py-0 text-[11px] font-semibold',
                              condicion.badgeClass,
                            )}
                          >
                            {condicion.label}
                          </Badge>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
                          <span className="min-w-0 truncate">
                            {item.motivosInternacion.join(' · ')}
                          </span>
                          <span
                            className="shrink-0 whitespace-nowrap tabular-nums"
                            title={formatearFechaHora(item.fechaFin)}
                          >
                            {formatearFechaHoraCorta(item.fechaFin)} · {textoEstadia}
                          </span>
                        </div>
                      </div>

                      <ChevronRightIcon className="size-3.5 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
