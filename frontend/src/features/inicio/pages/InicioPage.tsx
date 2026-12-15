import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ActivityIcon,
  ArrowRightIcon,
  BedSingleIcon,
  CalendarPlusIcon,
  CheckCircle2Icon,
  RefreshCwIcon,
  ShieldAlertIcon,
} from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { PageTitle } from '@/components/layout'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { InternacionesDashboardPanel } from '../components/InternacionesDashboardPanel'
import { PendientesDashboardPanel } from '../components/PendientesDashboardPanel'
import { useDashboard, type ResumenSector } from '../hooks/useDashboard'

const formatearFechaHoy = () => {
  const texto = new Intl.DateTimeFormat('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date())
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** Página de inicio (`/`) con tablero de vistazo del servicio ajustado al viewport sin scroll en desktop. */
export function InicioPage() {
  const [fechaHoy] = useState(formatearFechaHoy)
  const recargaManualRef = useRef(false)
  const [estadoAltas, setEstadoAltas] = useState<{ version: number; error: string | null }>({
    version: -1,
    error: null,
  })
  const [estadoPendientes, setEstadoPendientes] = useState<{
    version: number
    error: string | null
  }>({
    version: -1,
    error: null,
  })

  const {
    version,
    uco,
    sala,
    camasHabilitadas,
    camasOcupadas,
    camasDisponibles,
    camasAislamiento,
    porcentajeOcupacion,
    ingresosHoyUco,
    ingresosHoySala,
    ingresosHoy,
    internacionesMayorEstadia,
    cargandoInicial,
    actualizando,
    errorCamas,
    recargar,
  } = useDashboard()

  const registrarAltasCargadas = useCallback((v: number, error: string | null) => {
    setEstadoAltas({ version: v, error })
  }, [])

  const registrarPendientesCargados = useCallback((v: number, error: string | null) => {
    setEstadoPendientes({ version: v, error })
  }, [])

  const cargandoCamas = cargandoInicial || actualizando
  const cargandoInicialTablero =
    cargandoInicial || estadoAltas.version < 0 || estadoPendientes.version < 0
  const actualizandoTablero =
    version > 0 &&
    (cargandoCamas || estadoAltas.version < version || estadoPendientes.version < version)
  const deshabilitarActualizar = cargandoInicialTablero || actualizandoTablero

  const actualizar = () => {
    if (recargaManualRef.current || deshabilitarActualizar) return
    recargaManualRef.current = true
    recargar()
  }

  useEffect(() => {
    if (!recargaManualRef.current || actualizandoTablero) return
    recargaManualRef.current = false
    if (errorCamas || estadoAltas.error || estadoPendientes.error) {
      toast.error('No se pudieron actualizar los datos del tablero')
    } else {
      toast.success('Tablero actualizado')
    }
  }, [actualizandoTablero, errorCamas, estadoAltas.error, estadoPendientes.error])

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-3.5 [@media(min-height:740px)]:@[920px]/main:h-full">
      {/* Encabezado y actualización */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <PageTitle>{fechaHoy}</PageTitle>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 px-3"
            onClick={actualizar}
            disabled={deshabilitarActualizar}
          >
            <RefreshCwIcon
              className={cn("size-4", actualizandoTablero && "animate-spin")}
            />
            <span>{actualizandoTablero ? "Actualizando…" : "Actualizar"}</span>
          </Button>
        </div>
      </div>

      {errorCamas && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
          <span>
            No se pudieron actualizar los datos del tablero: {errorCamas}
          </span>
          <Button type="button" variant="outline" size="sm" onClick={recargar}>
            Reintentar
          </Button>
        </div>
      )}

      {/* Contenido del tablero: se atenúa y bloquea de forma uniforme durante una actualización */}
      <div
        aria-busy={actualizandoTablero}
        inert={actualizandoTablero || undefined}
        className={cn(
          "flex flex-col gap-3.5 transition-opacity [@media(min-height:740px)]:@[920px]/main:min-h-0 [@media(min-height:740px)]:@[920px]/main:flex-1",
          actualizandoTablero && "pointer-events-none opacity-50 select-none",
        )}
      >
        {/* 1. Tarjetas KPI principales */}
        {cargandoInicial ? (
          <div
            className="grid shrink-0 grid-cols-1 gap-3.5 @[480px]/main:grid-cols-2 @[920px]/main:grid-cols-4"
            aria-hidden="true"
          >
            {Array.from({ length: 4 }, (_, i) => (
              <Card key={i} className="h-24 animate-pulse bg-muted/40" />
            ))}
          </div>
        ) : (
          <section
            aria-label="Indicadores principales del servicio"
            className="grid shrink-0 grid-cols-1 gap-3.5 @[480px]/main:grid-cols-2 @[920px]/main:grid-cols-4"
          >
          <Card className="h-full gap-2 py-3">
            <CardContent className="flex flex-1 flex-col justify-between gap-1.5">
              <div className="flex min-h-10 items-start justify-between gap-2 @[960px]/main:min-h-7 @[960px]/main:items-center">
                <span className="text-sm font-bold tracking-wide text-muted-foreground uppercase">
                  Camas ocupadas
                </span>
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                  <ActivityIcon className="size-3.5" />
                </span>
              </div>
              <div className="flex h-7 items-center justify-between gap-2">
                <span className="text-2xl leading-none font-extrabold tracking-tight text-foreground tabular-nums">
                  {camasOcupadas}{" "}
                  <span className="text-sm font-semibold text-muted-foreground">
                    / {camasHabilitadas}
                  </span>
                </span>
                <Badge
                  variant="secondary"
                  className={cn(
                    "font-bold tabular-nums",
                    porcentajeOcupacion >= 85
                      ? "bg-estado-ocupada text-estado-ocupada-ink"
                      : "bg-primary/10 text-primary",
                  )}
                >
                  {porcentajeOcupacion}%
                </Badge>
              </div>
              <div className="flex h-5 items-center">
                <div
                  role="progressbar"
                  aria-label="Porcentaje de ocupación general"
                  aria-valuenow={porcentajeOcupacion}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-1.5 w-full overflow-clip rounded-full bg-muted"
                >
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      porcentajeOcupacion >= 85 ? "bg-brand" : "bg-primary",
                    )}
                    style={{ width: `${porcentajeOcupacion}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="h-full gap-2 py-3">
            <CardContent className="flex flex-1 flex-col justify-between gap-1.5">
              <div className="flex min-h-10 items-start justify-between gap-2 @[960px]/main:min-h-7 @[960px]/main:items-center">
                <span className="text-sm font-bold tracking-wide text-muted-foreground uppercase">
                  Camas disponibles
                </span>
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-estado-disponible text-estado-disponible-ink">
                  <CheckCircle2Icon className="size-3.5" />
                </span>
              </div>
              <span className="flex h-7 items-center text-2xl leading-none font-extrabold tracking-tight text-foreground tabular-nums">
                {camasDisponibles}
              </span>
              <p className="text-sm text-muted-foreground">
                <strong className="text-foreground">{uco.disponibles}</strong>{" "}
                en UCO ·{" "}
                <strong className="text-foreground">{sala.disponibles}</strong>{" "}
                en Sala
              </p>
            </CardContent>
          </Card>

          <Card className="h-full gap-2 py-3">
            <CardContent className="flex flex-1 flex-col justify-between gap-1.5">
              <div className="flex min-h-10 items-start justify-between gap-2 @[960px]/main:min-h-7 @[960px]/main:items-center">
                <span className="text-sm font-bold tracking-wide text-muted-foreground uppercase">
                  Camas en aislamiento
                </span>
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-estado-aislamiento text-estado-aislamiento-ink">
                  <ShieldAlertIcon className="size-3.5" />
                </span>
              </div>
              <span className="flex h-7 items-center text-2xl leading-none font-extrabold tracking-tight text-foreground tabular-nums">
                {camasAislamiento}
              </span>
              <p className="text-sm text-muted-foreground tabular-nums">
                <strong className="text-foreground">{uco.aislamiento}</strong>{" "}
                en UCO ·{" "}
                <strong className="text-foreground">{sala.aislamiento}</strong>{" "}
                en Sala
              </p>
            </CardContent>
          </Card>

          <Card className="h-full gap-2 py-3">
            <CardContent className="flex flex-1 flex-col justify-between gap-1.5">
              <div className="flex min-h-10 items-start justify-between gap-2 @[960px]/main:min-h-7 @[960px]/main:items-center">
                <span className="text-sm font-bold tracking-wide text-muted-foreground uppercase">
                  Ingresos de hoy
                </span>
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                  <CalendarPlusIcon className="size-3.5" />
                </span>
              </div>
              <span className="flex h-7 items-center text-2xl leading-none font-extrabold tracking-tight text-foreground tabular-nums">
                {ingresosHoy}
              </span>
              <p className="text-sm text-muted-foreground tabular-nums">
                <strong className="text-foreground">{ingresosHoyUco}</strong> en
                UCO ·{" "}
                <strong className="text-foreground">{ingresosHoySala}</strong>{" "}
                en Sala
              </p>
            </CardContent>
          </Card>
        </section>
      )}

      {/* 2. Cuerpo del dashboard: columna izquierda (sectores + internaciones con tabs) y columna derecha (pendientes a altura completa) */}
      <div className="grid grid-cols-1 items-stretch gap-3.5 @[920px]/main:grid-cols-12 [@media(min-height:740px)]:@[920px]/main:min-h-0 [@media(min-height:740px)]:@[920px]/main:flex-1">
        {/* Columna izquierda (7/12): estado de camas por sector + internaciones por tabs */}
        <div className="flex min-h-0 min-w-0 flex-col gap-3.5 @[920px]/main:col-span-7">
          <Card className="@container shrink-0 gap-2.5 py-3">
            <CardHeader className="flex shrink-0 flex-row flex-wrap items-center justify-between gap-2 border-b [.border-b]:pb-2.5">
              <CardTitle className="flex items-center gap-2 text-sm font-bold text-primary">
                <BedSingleIcon className="size-4 shrink-0" />
                <span>Estado de camas por sector</span>
              </CardTitle>
              <Link
                to="/camas"
                className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
              >
                <span>Ir a camas</span>
                <ArrowRightIcon className="size-3.5" />
              </Link>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 @[540px]:grid-cols-2">
              {cargandoInicial ? (
                <>
                  <div className="h-28 animate-pulse rounded-xl bg-muted/40" />
                  <div className="h-28 animate-pulse rounded-xl bg-muted/40" />
                </>
              ) : (
                <>
                  <SectorResumenCard
                    resumen={uco}
                    titulo="Unidad coronaria (UCO)"
                  />
                  <SectorResumenCard resumen={sala} titulo="Sala" />
                </>
              )}
            </CardContent>
          </Card>

          <InternacionesDashboardPanel
            internacionesMayorEstadia={internacionesMayorEstadia}
            cargandoCamasInicial={cargandoInicial}
            actualizandoCamas={actualizando}
            errorCamas={errorCamas}
            onReintentarCamas={recargar}
            refreshVersion={version}
            actualizandoGlobal={actualizandoTablero}
            onVersionCargada={registrarAltasCargadas}
          />
        </div>

        {/* Columna derecha (5/12): pendientes sin resolver ocupando todo el alto */}
        <div className="flex min-h-0 min-w-0 flex-col @[920px]/main:col-span-5">
          <PendientesDashboardPanel
            refreshVersion={version}
            actualizandoGlobal={actualizandoTablero}
            onVersionCargada={registrarPendientesCargados}
          />
        </div>
      </div>
      </div>
    </div>
  );
}

function SectorResumenCard({ resumen, titulo }: { resumen: ResumenSector; titulo: string }) {
  return (
    <div className="@container flex h-full flex-col justify-between gap-2 rounded-xl border bg-muted/20 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-bold text-foreground">{titulo}</h3>
          <p className="text-sm text-muted-foreground tabular-nums">
            {resumen.ocupadas} de {resumen.habilitadas} habilitadas ocupadas
          </p>
        </div>
        <span className="text-sm font-extrabold text-primary tabular-nums">
          {resumen.porcentajeOcupacion}%
        </span>
      </div>

      <div
        role="progressbar"
        aria-label={`Ocupación de ${titulo}`}
        aria-valuenow={resumen.porcentajeOcupacion}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 w-full overflow-clip rounded-full bg-muted"
      >
        <div
          className={cn(
            'h-full rounded-full transition-all',
            resumen.porcentajeOcupacion >= 85 ? 'bg-brand' : 'bg-primary',
          )}
          style={{ width: `${resumen.porcentajeOcupacion}%` }}
        />
      </div>

      <div className="grid grid-cols-1 gap-x-3 gap-y-1 text-sm @[260px]:grid-cols-[minmax(0,1fr)_auto]">
        <span className="flex items-center gap-1.5 whitespace-nowrap text-muted-foreground">
          <span className="size-2 shrink-0 rounded-full bg-estado-ocupada ring-1 ring-black/15 dark:bg-estado-ocupada-ink dark:ring-white/20" />
          Ocupadas: <strong className="text-foreground tabular-nums">{resumen.ocupadas}</strong>
        </span>
        <span className="flex items-center gap-1.5 whitespace-nowrap text-muted-foreground">
          <span className="size-2 shrink-0 rounded-full bg-estado-disponible ring-1 ring-black/15 dark:bg-estado-disponible-ink dark:ring-white/20" />
          Disponibles: <strong className="text-foreground tabular-nums">{resumen.disponibles}</strong>
        </span>
        <span className="flex items-center gap-1.5 whitespace-nowrap text-muted-foreground">
          <span className="size-2 shrink-0 rounded-full bg-estado-aislamiento ring-1 ring-black/15 dark:bg-estado-aislamiento-ink dark:ring-white/20" />
          Aislamiento:{' '}
          <strong className="text-foreground tabular-nums">{resumen.aislamiento}</strong>
        </span>
        <span className="flex items-center gap-1.5 whitespace-nowrap text-muted-foreground">
          <span className="size-2 shrink-0 rounded-full bg-estado-deshabilitada ring-1 ring-black/15 dark:bg-estado-deshabilitada-ink dark:ring-white/20" />
          Deshabilitadas:{' '}
          <strong className="text-foreground tabular-nums">{resumen.deshabilitadas}</strong>
        </span>
      </div>
    </div>
  )
}
