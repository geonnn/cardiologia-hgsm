import { useState } from 'react'
import { BedSingleIcon, ClipboardListIcon, EyeIcon, PlusIcon } from 'lucide-react'
import { useNavigate } from 'react-router'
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
import { diasEntre, formatearFechaHora, hoyIso } from '@/lib/fechas'
import { cn } from '@/lib/utils'
import { CONDICION_ALTA_POR_VALOR } from '../constants'
import { useInternacionesPaciente } from '../hooks/useInternacionesPaciente'
import { ManejoBadge } from './ManejoBadge'

interface HistorialInternacionesPanelProps {
  pacienteId: string
  tieneInternacionActiva: boolean
  onNuevaInternacion: () => void
}

/** Historial paginado, ordenado y filtrable de internaciones de un paciente (HU-21 / RF-48). */
export function HistorialInternacionesPanel({
  pacienteId,
  tieneInternacionActiva,
  onNuevaInternacion,
}: HistorialInternacionesPanelProps) {
  const navigate = useNavigate()
  const [hoy] = useState(hoyIso)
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
    internaciones,
    totalCount,
    totalPages,
    cargandoInicial,
    actualizando,
    error,
    recargar,
  } = useInternacionesPaciente(pacienteId)

  return (
    <div className="flex flex-col gap-4">
      {/* Barra de controles (RF-48.1 y RF-48.2) */}
      <Card className="gap-0 py-0">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
          <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end">
            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="hist-int-desde" className="text-sm font-semibold text-primary">
                Ingreso desde
              </label>
              <DatePicker
                id="hist-int-desde"
                max={fechaHasta || undefined}
                value={fechaDesde}
                onChange={setFechaDesde}
                aria-invalid={rangoFechasInvalido ? true : undefined}
                className="h-9 w-full bg-card sm:w-40"
                align="start"
              />
            </div>

            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="hist-int-hasta" className="text-sm font-semibold text-primary">
                Ingreso hasta
              </label>
              <DatePicker
                id="hist-int-hasta"
                min={fechaDesde || undefined}
                value={fechaHasta}
                onChange={setFechaHasta}
                aria-invalid={rangoFechasInvalido ? true : undefined}
                className="h-9 w-full bg-card sm:w-40"
                align="end"
              />
            </div>

            <div className="col-span-2 flex flex-col gap-1 sm:col-span-1">
              <label htmlFor="hist-int-orden" className="text-sm font-semibold text-primary">
                Orden
              </label>
              <Select
                value={ascendente ? 'asc' : 'desc'}
                onValueChange={(v) => setAscendente(v === 'asc')}
              >
                <SelectTrigger id="hist-int-orden" size="sm" className="w-full sm:w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="desc">Más reciente primero</SelectItem>
                  <SelectItem value="asc">Más antigua primero</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {tieneFiltrosActivos && (
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full sm:w-auto"
                onClick={limpiarFiltros}
              >
                Limpiar
              </Button>
            </div>
          )}

          {rangoFechasInvalido && (
            <p role="alert" className="w-full text-sm font-medium text-destructive">
              La fecha "desde" no puede ser posterior a la fecha "hasta".
            </p>
          )}
        </CardContent>
      </Card>

      {/* Contenido */}
      <div
        aria-busy={actualizando}
        className={cn('flex flex-col gap-3 transition-opacity', actualizando && 'opacity-60')}
      >
        {error ? (
          <Empty className="border-2 border-dashed bg-card py-10">
            <EmptyHeader>
              <EmptyTitle className="font-extrabold">
                No se pudo cargar el historial de internaciones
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
            <Card className="h-36 animate-pulse bg-muted/40" />
            <Card className="h-36 animate-pulse bg-muted/40" />
          </div>
        ) : internaciones.length === 0 ? (
          <Empty className="border-2 border-dashed bg-card py-12">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ClipboardListIcon />
              </EmptyMedia>
              <EmptyTitle className="font-extrabold">
                {tieneFiltrosActivos
                  ? 'No hay internaciones para el período seleccionado'
                  : 'Sin internaciones registradas'}
              </EmptyTitle>
              <EmptyDescription>
                {tieneFiltrosActivos
                  ? 'Probá ampliando o limpiando el rango de fechas.'
                  : 'Este paciente no registra internaciones previas ni una internación activa.'}
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              {tieneFiltrosActivos ? (
                <Button type="button" variant="outline" size="lg" className="h-10 px-4" onClick={limpiarFiltros}>
                  Limpiar filtros
                </Button>
              ) : !tieneInternacionActiva ? (
                <Button
                  type="button"
                  variant="brand"
                  size="lg"
                  className="h-10 px-4 font-semibold"
                  onClick={onNuevaInternacion}
                >
                  <PlusIcon className="size-4" strokeWidth={2.5} />
                  <span>Nueva internación</span>
                </Button>
              ) : null}
            </EmptyContent>
          </Empty>
        ) : (
          <>
            <div className="flex flex-col gap-3 [overflow-anchor:none]">
              {internaciones.map((item) => {
                const condicion = item.condicionAlta
                  ? CONDICION_ALTA_POR_VALOR[item.condicionAlta]
                  : null
                const diasEstadia = item.fechaFin
                  ? diasEntre(item.fechaInternacion, item.fechaFin)
                  : item.estaActiva
                    ? diasEntre(item.fechaInternacion, hoy)
                    : null
                const textoEstadia =
                  diasEstadia === null
                    ? '—'
                    : diasEstadia === 0
                      ? item.estaActiva
                        ? 'Ingresó hoy'
                        : 'Mismo día'
                      : diasEstadia === 1
                        ? '1 día'
                        : `${diasEstadia} días`
                return (
                  <Card
                    key={item.id}
                    className={cn(
                      'gap-0 py-0',
                      item.estaActiva && 'border-primary/35 ring-1 ring-primary/15',
                    )}
                  >
                    <CardContent className="flex flex-col gap-3.5 px-4 py-4 sm:px-5">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                          {item.estaActiva ? (
                            <Badge variant="success">En curso</Badge>
                          ) : (
                            condicion && (
                              <Badge
                                variant="secondary"
                                className={cn('font-semibold', condicion.badgeClass)}
                              >
                                {condicion.label}
                              </Badge>
                            )
                          )}
                          <span className="inline-flex items-center gap-1.5 text-base font-bold text-primary">
                            <BedSingleIcon className="size-4 shrink-0" />
                            <span>
                              Cama {item.cama.sector} #{item.cama.numeroCama}
                            </span>
                          </span>
                        </div>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="shrink-0"
                          onClick={() => navigate(`/internaciones/${item.id}`)}
                        >
                          <EyeIcon className="size-3.5" />
                          <span>Ver internación</span>
                        </Button>
                      </div>

                      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm @[480px]/main:grid-cols-2 @[860px]/main:grid-cols-4">
                        <div className="flex flex-col gap-0.5">
                          <dt className="font-medium text-muted-foreground">Ingreso</dt>
                          <dd className="font-semibold text-foreground tabular-nums">
                            {formatearFechaHora(item.fechaInternacion)}
                          </dd>
                        </div>

                        <div className="flex flex-col gap-0.5">
                          <dt className="font-medium text-muted-foreground">Egreso</dt>
                          <dd
                            className={cn(
                              'tabular-nums',
                              item.fechaFin
                                ? 'font-semibold text-foreground'
                                : 'font-medium text-muted-foreground',
                            )}
                          >
                            {item.fechaFin
                              ? formatearFechaHora(item.fechaFin)
                              : item.estaActiva
                                ? 'Internación en curso'
                                : '—'}
                          </dd>
                        </div>

                        <div className="flex flex-col gap-0.5">
                          <dt className="font-medium text-muted-foreground">Estadía</dt>
                          <dd className="font-semibold text-foreground tabular-nums">
                            {textoEstadia}
                          </dd>
                        </div>

                        <div className="flex flex-col gap-1">
                          <dt className="font-medium text-muted-foreground">Manejo</dt>
                          <dd>
                            <ManejoBadge
                              manejo={item.manejo}
                              sectorCama={item.cama.sector}
                              estaActiva={item.estaActiva}
                            />
                          </dd>
                        </div>
                      </dl>

                      {item.motivosInternacion.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-muted-foreground">
                            Motivos:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {item.motivosInternacion.map((m) => (
                              <Badge key={m.id} variant="subtle">
                                {m.nombre}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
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
                etiquetaSingular="internación"
                etiquetaPlural="internaciones"
                onPageChange={setPage}
                disabled={actualizando}
              />
            )}
          </>
        )}
      </div>
    </div>
  )
}
