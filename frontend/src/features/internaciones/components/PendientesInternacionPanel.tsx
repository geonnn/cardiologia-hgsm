import { useEffect, useRef, useState } from 'react'
import {
  CalendarIcon,
  CheckCircle2Icon,
  CheckIcon,
  CheckSquareIcon,
  ClockIcon,
  PlusIcon,
  RotateCcwIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Paginacion } from '@/components/layout'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { DatePicker } from '@/components/form/DatePicker'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { mensajeDeError } from '@/lib/api'
import { formatearFechaHora } from '@/lib/fechas'
import { cn } from '@/lib/utils'
import type { Pendiente } from '../api/internacionesApi'
import {
  usePendientesInternacion,
  type FiltroEstadoPendiente,
} from '../hooks/usePendientesInternacion'
import { NuevoPendienteDialog } from './NuevoPendienteDialog'

const DURACION_DESTACADO_MS = 5000
const MAX_PAGINAS_BUSQUEDA = 5

interface PendientesInternacionPanelProps {
  internacionId: string
  estaActiva: boolean
  pendienteDestacadoId?: string | null
  onDestacadoConsumido?: () => void
  onTotalCambio?: () => void
}

/** Listado, alta y marcado/desmarcado de pendientes asistenciales de una internación (HU-32 a HU-34). */
export function PendientesInternacionPanel({
  internacionId,
  estaActiva,
  pendienteDestacadoId,
  onDestacadoConsumido,
  onTotalCambio,
}: PendientesInternacionPanelProps) {
  const [dialogoAbierto, setDialogoAbierto] = useState(false)
  const [ultimoPropDestacado, setUltimoPropDestacado] = useState<string | null>(
    pendienteDestacadoId ?? null,
  )
  const [objetivoId, setObjetivoId] = useState<string | null>(pendienteDestacadoId ?? null)
  const onConsumidoRef = useRef(onDestacadoConsumido)

  if ((pendienteDestacadoId ?? null) !== ultimoPropDestacado) {
    setUltimoPropDestacado(pendienteDestacadoId ?? null)
    if (pendienteDestacadoId) setObjetivoId(pendienteDestacadoId)
  }

  useEffect(() => {
    onConsumidoRef.current = onDestacadoConsumido
  }, [onDestacadoConsumido])

  const {
    page,
    setPage,
    estado,
    setEstado,
    fechaDesde,
    setFechaDesde,
    fechaHasta,
    setFechaHasta,
    ascendente,
    setAscendente,
    limpiarFiltros,
    tieneFiltrosActivos,
    rangoFechasInvalido,
    pendientes,
    paginaCargada,
    totalCount,
    totalPages,
    cargandoInicial,
    actualizando,
    error,
    recargar,
    agregar,
    marcarRealizado,
    desmarcarRealizado,
    estaProcesando,
  } = usePendientesInternacion(internacionId)

  const datosSincronizadosConPagina = paginaCargada === page
  const encontradoEnPagina = Boolean(
    objetivoId &&
      datosSincronizadosConPagina &&
      pendientes.some((item) => item.id === objetivoId),
  )
  const destacadoId = encontradoEnPagina ? objetivoId : null

  useEffect(() => {
    if (!destacadoId) return
    onConsumidoRef.current?.()
    const frame = window.requestAnimationFrame(() => {
      document
        .getElementById(`pendiente-${destacadoId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
    const timer = window.setTimeout(() => setObjetivoId(null), DURACION_DESTACADO_MS)
    return () => {
      window.cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    }
  }, [destacadoId])

  useEffect(() => {
    if (!objetivoId || encontradoEnPagina || cargandoInicial || actualizando) return
    if (!error && !datosSincronizadosConPagina) return
    const debeAvanzar = !error && page < Math.min(totalPages, MAX_PAGINAS_BUSQUEDA)
    const timer = window.setTimeout(() => {
      if (debeAvanzar) {
        setPage(page + 1)
      } else {
        setObjetivoId(null)
        onConsumidoRef.current?.()
      }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [
    objetivoId,
    encontradoEnPagina,
    datosSincronizadosConPagina,
    cargandoInicial,
    actualizando,
    error,
    page,
    totalPages,
    setPage,
  ])

  const handleDesmarcar = async (item: Pendiente) => {
    try {
      await desmarcarRealizado(item.id)
      toast.success(`"${item.titulo}" volvió a estado no realizado`)
    } catch (err: unknown) {
      toast.error(mensajeDeError(err))
    }
  }

  const handleMarcarRealizado = async (item: Pendiente) => {
    try {
      await marcarRealizado(item.id)
      toast.success(`"${item.titulo}" marcado como realizado`, {
        action: {
          label: 'Deshacer',
          onClick: () => {
            void handleDesmarcar(item)
          },
        },
      })
    } catch (err: unknown) {
      toast.error(mensajeDeError(err))
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Barra de filtros y acción principal (RF-44, RF-45.1, RF-45.2) */}
      <Card className="gap-0 py-0">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
          <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end">
            <div className="col-span-2 flex flex-col gap-1 sm:col-span-1">
              <label htmlFor="pend-estado" className="text-sm font-semibold text-primary">
                Estado
              </label>
              <Select
                value={estado}
                onValueChange={(v) => setEstado(v as FiltroEstadoPendiente)}
              >
                <SelectTrigger id="pend-estado" size="sm" className="w-full sm:w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  <SelectItem value="pendientes">No realizados</SelectItem>
                  <SelectItem value="realizados">Realizados</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="pend-desde" className="text-sm font-semibold text-primary">
                Carga desde
              </label>
              <DatePicker
                id="pend-desde"
                max={fechaHasta || undefined}
                value={fechaDesde}
                onChange={setFechaDesde}
                aria-invalid={rangoFechasInvalido ? true : undefined}
                className="h-9 w-full bg-card sm:w-40"
                align="start"
              />
            </div>

            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="pend-hasta" className="text-sm font-semibold text-primary">
                Carga hasta
              </label>
              <DatePicker
                id="pend-hasta"
                min={fechaDesde || undefined}
                value={fechaHasta}
                onChange={setFechaHasta}
                aria-invalid={rangoFechasInvalido ? true : undefined}
                className="h-9 w-full bg-card sm:w-40"
                align="end"
              />
            </div>

            <div className="col-span-2 flex flex-col gap-1 sm:col-span-1">
              <label htmlFor="pend-orden" className="text-sm font-semibold text-primary">
                Orden
              </label>
              <Select
                value={ascendente ? 'asc' : 'desc'}
                onValueChange={(v) => setAscendente(v === 'asc')}
              >
                <SelectTrigger id="pend-orden" size="sm" className="w-full sm:w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="desc">Más reciente primero</SelectItem>
                  <SelectItem value="asc">Más antiguo primero</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            {tieneFiltrosActivos && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="flex-1 sm:flex-none"
                onClick={limpiarFiltros}
              >
                Limpiar
              </Button>
            )}

            {estaActiva ? (
              <Button
                type="button"
                variant="brand"
                size="sm"
                className="flex-1 font-semibold sm:flex-none"
                onClick={() => setDialogoAbierto(true)}
              >
                <PlusIcon className="size-4" strokeWidth={2.5} />
                <span>Nuevo pendiente</span>
              </Button>
            ) : (
              <Badge variant="outline" className="h-8 px-2.5 text-sm font-medium text-muted-foreground">
                Internación finalizada · solo lectura
              </Badge>
            )}
          </div>

          {rangoFechasInvalido && (
            <p role="alert" className="w-full text-sm font-medium text-destructive">
              La fecha "desde" no puede ser posterior a la fecha "hasta".
            </p>
          )}
        </CardContent>
      </Card>

      {/* Listado de pendientes */}
      <div
        aria-busy={actualizando}
        className={cn('flex flex-col gap-3 transition-opacity', actualizando && 'opacity-60')}
      >
        {error ? (
          <Empty className="border-2 border-dashed bg-card py-10">
            <EmptyHeader>
              <EmptyTitle className="font-extrabold">
                No se pudieron cargar los pendientes
              </EmptyTitle>
              <EmptyDescription>{error}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button type="button" variant="outline" size="lg" className="h-10 px-4" onClick={recargar}>
                Reintentar
              </Button>
            </EmptyContent>
          </Empty>
        ) : cargandoInicial ? (
          <div className="flex flex-col gap-3" aria-hidden="true">
            <Card className="h-24 animate-pulse bg-muted/40" />
            <Card className="h-24 animate-pulse bg-muted/40" />
          </div>
        ) : pendientes.length === 0 ? (
          <Empty className="border-2 border-dashed bg-card py-12">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CheckSquareIcon />
              </EmptyMedia>
              <EmptyTitle className="font-extrabold">
                {tieneFiltrosActivos
                  ? 'No hay pendientes con los filtros aplicados'
                  : 'Sin pendientes registrados'}
              </EmptyTitle>
              <EmptyDescription>
                {tieneFiltrosActivos
                  ? 'Probá cambiando el estado o limpiando el rango de fechas.'
                  : estaActiva
                    ? ''
                    : 'No se registraron pendientes durante esta internación.'}
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              {tieneFiltrosActivos ? (
                <Button type="button" variant="outline" size="lg" className="h-10 px-4" onClick={limpiarFiltros}>
                  Limpiar filtros
                </Button>
              ) : estaActiva ? (
                <Button
                  type="button"
                  variant="brand"
                  size="lg"
                  className="h-10 px-4 font-semibold"
                  onClick={() => setDialogoAbierto(true)}
                >
                  <PlusIcon className="size-4" strokeWidth={2.5} />
                  <span>Nuevo pendiente</span>
                </Button>
              ) : null}
            </EmptyContent>
          </Empty>
        ) : (
          <>
            <div className="flex flex-col gap-3 [overflow-anchor:none]">
              {pendientes.map((item) => {
                const procesando = estaProcesando(item.id)
                const destacado = item.id === destacadoId
                return (
                  <Card
                    key={item.id}
                    id={`pendiente-${item.id}`}
                    data-destacado={destacado ? 'true' : undefined}
                    className={cn(
                      '@container gap-0 border-l-4 py-0 transition-colors',
                      item.estaRealizado
                        ? 'border-l-emerald-500/70 bg-muted/20'
                        : 'border-amber-200/80 border-l-amber-500 bg-card shadow-xs dark:border-amber-500/35 dark:border-l-amber-400',
                      destacado && 'animate-pendiente-destacado',
                    )}
                  >
                    <CardContent className="flex flex-col gap-2.5 px-4 py-4 sm:px-5">
                      <div className="flex flex-col gap-2.5 @[520px]:flex-row @[520px]:items-start @[520px]:justify-between @[520px]:gap-3">
                        <div className="flex min-w-0 flex-wrap items-center gap-2 @[520px]:flex-1">
                          {item.estaRealizado ? (
                            <Badge
                              variant="secondary"
                              className="inline-flex shrink-0 items-center gap-1 bg-emerald-100 font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200"
                            >
                              <CheckCircle2Icon className="size-3.5" />
                              <span>Realizado</span>
                            </Badge>
                          ) : (
                            <Badge
                              variant="secondary"
                              className="inline-flex shrink-0 items-center gap-1 bg-amber-100 font-semibold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200"
                            >
                              <ClockIcon className="size-3.5" />
                              <span>No realizado</span>
                            </Badge>
                          )}

                          <h3
                            className={cn(
                              'min-w-0 text-base font-bold break-words [overflow-wrap:anywhere]',
                              item.estaRealizado ? 'text-foreground/80' : 'text-primary',
                            )}
                          >
                            {item.titulo}
                          </h3>
                        </div>

                        {estaActiva && (
                          item.estaRealizado ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="w-fit shrink-0 text-muted-foreground hover:text-foreground"
                              disabled={procesando}
                              onClick={() => void handleDesmarcar(item)}
                            >
                              <RotateCcwIcon className="size-3.5" />
                              <span>{procesando ? 'Revirtiendo…' : 'Desmarcar'}</span>
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="brand"
                              size="sm"
                              className="w-fit shrink-0 font-semibold"
                              disabled={procesando}
                              onClick={() => void handleMarcarRealizado(item)}
                            >
                              <CheckIcon className="size-4" />
                              <span>{procesando ? 'Marcando…' : 'Marcar realizado'}</span>
                            </Button>
                          )
                        )}
                      </div>

                      <p
                        className={cn(
                          'min-w-0 text-sm leading-relaxed break-words whitespace-pre-wrap [overflow-wrap:anywhere]',
                          item.estaRealizado ? 'text-muted-foreground' : 'text-foreground',
                        )}
                      >
                        {item.descripcion}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <CalendarIcon className="size-3.5" />
                          <span>
                            Cargado:{' '}
                            <strong className="text-foreground/85">
                              {formatearFechaHora(item.fechaCarga)}
                            </strong>
                          </span>
                        </span>

                        {item.estaRealizado && item.fechaResolucion && (
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2Icon className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span>
                              Resuelto:{' '}
                              <strong className="text-foreground/85">
                                {formatearFechaHora(item.fechaResolucion)}
                              </strong>
                            </span>
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>

            {totalPages > 1 && (
              <Paginacion
                page={page}
                totalPages={totalPages}
                totalCount={totalCount}
                etiquetaSingular="pendiente"
                etiquetaPlural="pendientes"
                onPageChange={setPage}
                disabled={actualizando}
              />
            )}
          </>
        )}
      </div>

      {/* Modal de creación */}
      <NuevoPendienteDialog
        open={dialogoAbierto}
        onOpenChange={setDialogoAbierto}
        onGuardar={async (payload) => {
          await agregar(payload)
          onTotalCambio?.()
          toast.success('Pendiente agregado correctamente')
        }}
      />
    </div>
  )
}
