import { useState } from 'react'
import { CalendarIcon, FileTextIcon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { Paginacion } from '@/components/layout'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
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
import { useBloqueoAccion } from '@/hooks/useBloqueoAccion'
import { mensajeDeError } from '@/lib/api'
import { formatearFechaHora } from '@/lib/fechas'
import { cn } from '@/lib/utils'
import type { Evolucion } from '../api/internacionesApi'
import { useEvolucionesInternacion } from '../hooks/useEvolucionesInternacion'
import { EvolucionDialog } from './EvolucionDialog'

interface EvolucionesInternacionPanelProps {
  internacionId: string
  estaActiva: boolean
  fechaIngresoIso?: string
  onTotalCambio?: () => void
}

/** Listado cronológico, filtrado temporal, alta, edición de la última nota y eliminación de evoluciones clínicas (HU-23, HU-24). */
export function EvolucionesInternacionPanel({
  internacionId,
  estaActiva,
  fechaIngresoIso,
  onTotalCambio,
}: EvolucionesInternacionPanelProps) {
  const [dialogoAbierto, setDialogoAbierto] = useState(false)
  const [evolucionEnEdicion, setEvolucionEnEdicion] = useState<Evolucion | null>(null)
  const [evolucionAEliminar, setEvolucionAEliminar] = useState<Evolucion | null>(null)
  const modalEliminarAbierto = Boolean(evolucionAEliminar)
  const {
    ejecutando: eliminando,
    bloqueado: bloqueoEliminacion,
    ejecutar: ejecutarEliminacion,
  } = useBloqueoAccion(modalEliminarAbierto)

  const {
    page,
    setPage,
    fechaDesde,
    setFechaDesde,
    fechaHasta,
    setFechaHasta,
    ascendente,
    setAscendente,
    limpiarFiltros,
    tieneFiltrosActivos,
    rangoFechasInvalido,
    evoluciones,
    ultimaEvolucion,
    totalCount,
    totalPages,
    cargandoInicial,
    actualizando,
    error,
    recargar,
    crear,
    modificar,
    eliminar,
  } = useEvolucionesInternacion(internacionId, estaActiva)

  const abrirNueva = () => {
    setEvolucionEnEdicion(null)
    setDialogoAbierto(true)
  }

  const abrirEditar = (item: Evolucion) => {
    setEvolucionEnEdicion(item)
    setDialogoAbierto(true)
  }

  const confirmarEliminacion = () => {
    if (!evolucionAEliminar) return
    return ejecutarEliminacion(async () => {
      try {
        await eliminar(evolucionAEliminar.id)
        onTotalCambio?.()
        toast.success('Evolución eliminada correctamente')
        setEvolucionAEliminar(null)
      } catch (err: unknown) {
        toast.error(mensajeDeError(err))
      }
    })
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Barra de controles (RF-38, RF-39.1, RF-39.2) */}
      <Card className="gap-0 py-0">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
          <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end">
            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="evol-desde" className="text-sm font-semibold text-primary">
                Fecha desde
              </label>
              <DatePicker
                id="evol-desde"
                max={fechaHasta || undefined}
                value={fechaDesde}
                onChange={setFechaDesde}
                aria-invalid={rangoFechasInvalido ? true : undefined}
                className="h-9 w-full bg-card sm:w-40"
                align="start"
              />
            </div>

            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="evol-hasta" className="text-sm font-semibold text-primary">
                Fecha hasta
              </label>
              <DatePicker
                id="evol-hasta"
                min={fechaDesde || undefined}
                value={fechaHasta}
                onChange={setFechaHasta}
                aria-invalid={rangoFechasInvalido ? true : undefined}
                className="h-9 w-full bg-card sm:w-40"
                align="end"
              />
            </div>

            <div className="col-span-2 flex flex-col gap-1 sm:col-span-1">
              <label htmlFor="evol-orden" className="text-sm font-semibold text-primary">
                Orden
              </label>
              <Select
                value={ascendente ? 'asc' : 'desc'}
                onValueChange={(v) => setAscendente(v === 'asc')}
              >
                <SelectTrigger id="evol-orden" size="sm" className="w-full sm:w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="desc">Más reciente primero</SelectItem>
                  <SelectItem value="asc">Más antigua primero</SelectItem>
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
                onClick={abrirNueva}
              >
                <PlusIcon className="size-4" strokeWidth={2.5} />
                <span>Nueva nota de evolución</span>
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

      {/* Listado de evoluciones */}
      <div
        aria-busy={actualizando}
        className={cn('flex flex-col gap-3 transition-opacity', actualizando && 'opacity-60')}
      >
        {error ? (
          <Empty className="border-2 border-dashed bg-card py-10">
            <EmptyHeader>
              <EmptyTitle className="font-extrabold">
                No se pudieron cargar las evoluciones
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
        ) : evoluciones.length === 0 ? (
          <Empty className="border-2 border-dashed bg-card py-12">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FileTextIcon />
              </EmptyMedia>
              <EmptyTitle className="font-extrabold">
                {tieneFiltrosActivos
                  ? 'No hay evoluciones para el período seleccionado'
                  : 'Sin evoluciones registradas'}
              </EmptyTitle>
              <EmptyDescription>
                {tieneFiltrosActivos
                  ? 'Probá ampliando o limpiando el rango de fechas.'
                  : estaActiva
                    ? ''
                    : 'No se registraron notas de evolución durante esta internación.'}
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
                  onClick={abrirNueva}
                >
                  <PlusIcon className="size-4" strokeWidth={2.5} />
                  <span>Nueva nota de evolución</span>
                </Button>
              ) : null}
            </EmptyContent>
          </Empty>
        ) : (
          <>
            <div className="flex flex-col gap-3 [overflow-anchor:none]">
              {evoluciones.map((item) => (
                <Card
                  key={item.id}
                  className={cn(
                    'gap-0 border-l-4 py-0 transition-colors',
                    item.esUltima
                      ? 'border-l-primary bg-card shadow-xs ring-1 ring-primary/15'
                      : 'border-l-muted-foreground/30 bg-muted/20',
                  )}
                >
                  <CardContent className="flex flex-col gap-2.5 px-4 py-4 sm:px-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant="secondary"
                          className="inline-flex items-center gap-1.5 bg-primary/10 px-2.5 py-1 text-sm font-semibold text-primary tabular-nums"
                        >
                          <CalendarIcon className="size-3.5" />
                          <span>{formatearFechaHora(item.fecha)}</span>
                        </Badge>

                          {item.esUltima && (
                            <Badge
                              className={cn(
                                'font-semibold',
                                estaActiva
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-primary text-primary-foreground',
                              )}
                            >
                              Última evolución
                            </Badge>
                          )}
                      </div>

                      {estaActiva && (
                        <div className="flex flex-wrap items-center gap-2">
                          {item.esUltima && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => abrirEditar(item)}
                            >
                              <PencilIcon className="size-3.5" />
                              <span>Editar</span>
                            </Button>
                          )}

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setEvolucionAEliminar(item)}
                          >
                            <Trash2Icon className="size-3.5" />
                            <span>Eliminar</span>
                          </Button>
                        </div>
                      )}
                    </div>

                    <p
                      className={cn(
                        'min-w-0 text-sm leading-relaxed break-words whitespace-pre-wrap [overflow-wrap:anywhere]',
                        item.esUltima ? 'text-foreground' : 'text-foreground/85',
                      )}
                    >
                      {item.detalle}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {totalPages > 1 && (
              <Paginacion
                page={page}
                totalPages={totalPages}
                totalCount={totalCount}
                etiquetaSingular="evolución"
                etiquetaPlural="evoluciones"
                onPageChange={setPage}
                disabled={actualizando}
              />
            )}
          </>
        )}
      </div>

      {/* Modal de creación / edición de la última evolución */}
      <EvolucionDialog
        open={dialogoAbierto}
        evolucion={evolucionEnEdicion}
        ultimaEvolucionDetalle={ultimaEvolucion?.detalle ?? null}
        fechaIngresoIso={fechaIngresoIso}
        onOpenChange={(next) => {
          setDialogoAbierto(next)
          if (!next) setEvolucionEnEdicion(null)
        }}
        onGuardar={async (payload) => {
          if (evolucionEnEdicion) {
            await modificar(evolucionEnEdicion.id, payload)
            toast.success('Evolución actualizada correctamente')
          } else {
            await crear({ detalle: payload.detalle, fecha: payload.fecha })
            onTotalCambio?.()
            toast.success('Evolución registrada correctamente')
          }
        }}
      />

      {/* Confirmación de eliminación */}
      <AlertDialog
        open={Boolean(evolucionAEliminar)}
        onOpenChange={(next) => {
          if (!eliminando && !next) setEvolucionAEliminar(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-extrabold text-primary">
              Eliminar evolución
            </AlertDialogTitle>
            <AlertDialogDescription>
              {evolucionAEliminar && (
                <>
                  ¿Seguro que querés eliminar la evolución del{' '}
                  <strong className="text-foreground">
                    {formatearFechaHora(evolucionAEliminar.fecha)}
                  </strong>
                  ? Esta acción no se puede deshacer.
                  {evolucionAEliminar.esUltima &&
                    ' Al ser la última evolución, el registro anterior (si existe) pasará a figurar como último.'}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel size="lg" className="h-10 px-4" disabled={bloqueoEliminacion}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              size="lg"
              className="h-10 px-4"
              disabled={bloqueoEliminacion}
              onClick={(e) => {
                e.preventDefault()
                void confirmarEliminacion()
              }}
            >
              {eliminando ? 'Eliminando…' : 'Eliminar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
