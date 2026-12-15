import { useEffect, useRef, useState } from 'react'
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
import {
  dateLocalAIso,
  diasEntre,
  formatearFechaHora,
  formatearFechaHoraCorta,
} from '@/lib/fechas'
import { cn } from '@/lib/utils'
import type { InternacionActivaResumen } from '../hooks/useDashboard'
import { useFilasVisibles } from '../hooks/useFilasVisibles'
import {
  InternacionesListadoDialog,
  type ModoListadoInternaciones,
} from './InternacionesListadoDialog'

type TabInternaciones = ModoListadoInternaciones

const TABS: ReadonlyArray<{ valor: TabInternaciones; label: string }> = [
  { valor: 'estadia', label: 'Mayor estadía' },
  { valor: 'altas', label: 'Altas recientes' },
]

const ALTURA_FILA_PX = 56
const RESERVA_PIE_PX = 24
const LIMITE_ALTAS = 30
const DIAS_ALTAS_RECIENTES = 30

const fechaHaceDiasIso = (dias: number): string => {
  const fecha = new Date()
  fecha.setDate(fecha.getDate() - dias)
  return dateLocalAIso(fecha)
}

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
  /** true cuando todo el tablero está atenuado por una recarga global (evita doble opacidad). */
  actualizandoGlobal?: boolean
  onVersionCargada?: (version: number, error: string | null) => void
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
  actualizandoGlobal = false,
  onVersionCargada,
  className,
}: InternacionesDashboardPanelProps) {
  const [tab, setTab] = useState<TabInternaciones>('estadia')
  const [modalAbierto, setModalAbierto] = useState<ModoListadoInternaciones | null>(null)
  const [reintentoAltas, setReintentoAltas] = useState(0)
  const listaRef = useRef<HTMLDivElement>(null)

  const fechaDesdeAltas = fechaHaceDiasIso(DIAS_ALTAS_RECIENTES)

  const altasQuery = useApiQuery<PaginatedListOfInternacionAltaResumenDto>(
    listarAltasInternacionesRequest({
      page: 1,
      pageSize: LIMITE_ALTAS,
      fechaDesde: fechaDesdeAltas,
      ascendente: false,
    }),
    { deps: [refreshVersion, reintentoAltas] },
  )

  useEffect(() => {
    if (altasQuery.cargando) return
    onVersionCargada?.(refreshVersion, altasQuery.error)
  }, [altasQuery.cargando, altasQuery.error, refreshVersion, onVersionCargada])

  const altas = altasQuery.data?.items ?? []
  const totalAltas = altasQuery.data?.totalCount ?? 0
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
    totalItems: tab === 'estadia' ? internacionesMayorEstadia.length : totalAltas,
    reservaPiePx: RESERVA_PIE_PX,
    minimo: 1,
    fallback: 4,
  })

  const estadiaVisibles = internacionesMayorEstadia.slice(0, cantidadVisible)
  const estadiaRestantes = Math.max(0, internacionesMayorEstadia.length - estadiaVisibles.length)
  const altasVisibles = altas.slice(0, cantidadVisible)
  const altasRestantes = Math.max(0, totalAltas - altasVisibles.length)

  const panelId = 'inicio-internaciones-tabpanel'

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
          className="-my-0.5 inline-flex h-7 shrink-0 items-center gap-0.5 rounded-md border bg-muted p-0.5 text-xs leading-none font-semibold sm:h-6"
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
                  <div className="flex h-6 shrink-0 items-end justify-center">
                    <button
                      type="button"
                      onClick={() => setModalAbierto('estadia')}
                      className="inline-flex items-center gap-0.5 rounded px-2 py-0.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring tabular-nums"
                    >
                      <span>
                        +{estadiaRestantes}{' '}
                        {estadiaRestantes === 1
                          ? 'internación activa más'
                          : 'internaciones activas más'}
                      </span>
                      <ChevronRightIcon className="size-3" />
                    </button>
                  </div>
                )}
              </>
            )
          ) : altasVisibles.length === 0 ? (
            <p className="flex flex-1 items-center justify-center py-4 text-center text-sm text-muted-foreground">
              No se registraron altas en los últimos {DIAS_ALTAS_RECIENTES} días.
            </p>
          ) : (
            <>
              <ul className="min-h-0 flex-1 overflow-hidden">
                {altasVisibles.map((item) => {
                  const condicion = CONDICION_ALTA_POR_VALOR[item.condicionAlta]
                  const textoEstadia = formatearEstadia(item.fechaInternacion, item.fechaFin)
                  return (
                    <li
                      key={item.id}
                      className="min-h-14 border-b border-border/70 py-2 last:border-b-0 @[920px]/main:h-14 @[920px]/main:py-0"
                    >
                      <Link
                        to={`/internaciones/${item.id}?desde=inicio`}
                        className="group flex min-h-10 items-center gap-2 transition-colors hover:bg-muted/35 sm:-mx-2 sm:rounded-lg sm:px-2 @[920px]/main:h-full"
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

                        <ChevronRightIcon className="size-3.5 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                      </Link>
                    </li>
                  )
                })}
              </ul>

              {altasRestantes > 0 && (
                <div className="flex h-6 shrink-0 items-end justify-center">
                  <button
                    type="button"
                    onClick={() => setModalAbierto('altas')}
                    className="inline-flex items-center gap-0.5 rounded px-2 py-0.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring tabular-nums"
                  >
                    <span>
                      +{altasRestantes} {altasRestantes === 1 ? 'alta más' : 'altas más'} (últimos{' '}
                      {DIAS_ALTAS_RECIENTES} días)
                    </span>
                    <ChevronRightIcon className="size-3" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </CardContent>

      <InternacionesListadoDialog
        modo={modalAbierto}
        onOpenChange={(abierto) => {
          if (!abierto) setModalAbierto(null)
        }}
        internacionesMayorEstadia={internacionesMayorEstadia}
        fechaDesdeAltas={fechaDesdeAltas}
        diasAltas={DIAS_ALTAS_RECIENTES}
        refreshVersion={refreshVersion}
      />
    </Card>
  )
}
