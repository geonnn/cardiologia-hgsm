import { useState } from 'react'
import { CalendarIcon, PlusIcon, StethoscopeIcon, Trash2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { DatePicker } from '@/components/form/DatePicker'
import { Paginacion } from '@/components/layout'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useApiQuery } from '@/hooks/useApiQuery'
import { mensajeDeError } from '@/lib/api'
import { formatearFecha } from '@/lib/fechas'
import { cn } from '@/lib/utils'
import { listarTiposEstudioRequest, type TipoEstudio } from '../api/catalogosApi'
import type { Estudio } from '../api/pacientesApi'
import { useEstudiosPaciente } from '../hooks/useEstudiosPaciente'
import { ConfirmarEliminacionDialog } from './ConfirmarEliminacionDialog'
import { NuevoEstudioDialog } from './NuevoEstudioDialog'

interface EstudiosPacientePanelProps {
  pacienteId: string
  fechaNacimiento?: string
  onTotalCambio?: () => void
}

/** Listado paginado y filtrable por tipo y rango de fechas de estudios complementarios (RF-35 a RF-37). */
export function EstudiosPacientePanel({
  pacienteId,
  fechaNacimiento,
  onTotalCambio,
}: EstudiosPacientePanelProps) {
  const [estudioAbierto, setEstudioAbierto] = useState(false)
  const [confirmacionAbierta, setConfirmacionAbierta] = useState(false)
  const [estudioAEliminar, setEstudioAEliminar] = useState<Estudio | null>(null)

  const tiposQuery = useApiQuery<TipoEstudio[]>(listarTiposEstudioRequest())
  const tipos = tiposQuery.data ?? []

  const {
    page,
    setPage,
    tipoEstudioId,
    setTipoEstudioId,
    fechaDesde,
    setFechaDesde,
    fechaHasta,
    setFechaHasta,
    limpiarFiltros,
    tieneFiltrosActivos,
    rangoFechasInvalido,
    estudios,
    totalCount,
    totalPages,
    cargandoInicial,
    actualizando,
    error,
    recargar,
    agregar,
    eliminar,
  } = useEstudiosPaciente(pacienteId)

  const solicitarEliminar = (estudio: Estudio) => {
    setEstudioAEliminar(estudio)
    setConfirmacionAbierta(true)
  }

  const confirmarEliminacion = async () => {
    if (!estudioAEliminar) return
    try {
      await eliminar(estudioAEliminar.id)
      onTotalCambio?.()
      toast.success('Estudio eliminado correctamente')
    } catch (err: unknown) {
      toast.error(mensajeDeError(err))
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Barra de filtros y alta */}
      <Card className="gap-0 py-0">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
          <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end">
            <div className="col-span-2 flex flex-col gap-1 sm:col-span-1">
              <label htmlFor="est-tipo" className="text-sm font-semibold text-primary">
                Tipo de estudio
              </label>
              <Select
                value={tipoEstudioId !== null ? String(tipoEstudioId) : 'todos'}
                onValueChange={(v) => setTipoEstudioId(v === 'todos' ? null : Number(v))}
              >
                <SelectTrigger id="est-tipo" size="sm" className="w-full sm:w-52">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  {tipos.map((t) => (
                    <SelectItem key={t.id} value={String(t.id)}>
                      {t.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="est-desde" className="text-sm font-semibold text-primary">
                Fecha desde
              </label>
              <DatePicker
                id="est-desde"
                max={fechaHasta || undefined}
                value={fechaDesde}
                onChange={setFechaDesde}
                aria-invalid={rangoFechasInvalido ? true : undefined}
                className="h-9 w-full bg-card sm:w-40"
                align="start"
              />
            </div>

            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="est-hasta" className="text-sm font-semibold text-primary">
                Fecha hasta
              </label>
              <DatePicker
                id="est-hasta"
                min={fechaDesde || undefined}
                value={fechaHasta}
                onChange={setFechaHasta}
                aria-invalid={rangoFechasInvalido ? true : undefined}
                className="h-9 w-full bg-card sm:w-40"
                align="end"
              />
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

            <Button
              type="button"
              variant="brand"
              size="sm"
              className="flex-1 font-semibold sm:flex-none"
              onClick={() => setEstudioAbierto(true)}
            >
              <PlusIcon className="size-4" strokeWidth={2.5} />
              <span>Nuevo estudio médico</span>
            </Button>
          </div>

          {rangoFechasInvalido && (
            <p role="alert" className="w-full text-sm font-medium text-destructive">
              La fecha "desde" no puede ser posterior a la fecha "hasta".
            </p>
          )}

          {tiposQuery.error && (
            <p role="alert" className="w-full text-sm font-medium text-destructive">
              No se pudieron cargar los tipos de estudio: {tiposQuery.error}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Listado */}
      <div
        aria-busy={actualizando}
        className={cn('flex flex-col gap-3 transition-opacity', actualizando && 'opacity-60')}
      >
        {error ? (
          <Empty className="border-2 border-dashed bg-card py-10">
            <EmptyHeader>
              <EmptyTitle className="font-extrabold">No se pudieron cargar los estudios</EmptyTitle>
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
        ) : estudios.length === 0 ? (
          <Empty className="border-2 border-dashed bg-card py-12">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <StethoscopeIcon />
              </EmptyMedia>
              <EmptyTitle className="font-extrabold">
                {tieneFiltrosActivos
                  ? 'No hay estudios para los filtros seleccionados'
                  : 'Sin estudios registrados'}
              </EmptyTitle>
              <EmptyDescription>
                {tieneFiltrosActivos
                  ? 'Probá cambiando el tipo de estudio o ampliando el rango de fechas.'
                  : 'El paciente aún no cuenta con estudios médicos complementarios cargados.'}
              </EmptyDescription>
            </EmptyHeader>
            {tieneFiltrosActivos && (
              <EmptyContent>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="h-10 px-4"
                  onClick={limpiarFiltros}
                >
                  Limpiar filtros
                </Button>
              </EmptyContent>
            )}
          </Empty>
        ) : (
          <>
            <div className="flex flex-col gap-3 [overflow-anchor:none]">
              {estudios.map((est) => (
                <Card key={est.id} className="@container gap-3 py-4">
                  <CardHeader className="flex flex-col gap-2 pb-0 @[520px]:flex-row @[520px]:items-start @[520px]:justify-between @[520px]:gap-3">
                    <div className="flex min-w-0 flex-wrap items-center gap-2 @[520px]:flex-1">
                      <Badge
                        variant="subtle"
                        className="h-auto max-w-full shrink-0 py-0.5 text-left whitespace-normal"
                      >
                        {est.tipoEstudio.nombre}
                      </Badge>
                      <CardTitle className="min-w-0 text-base font-bold break-words text-foreground [overflow-wrap:anywhere]">
                        {est.titulo}
                      </CardTitle>
                    </div>
                    <div className="flex items-center justify-between gap-3 @[520px]:shrink-0 @[520px]:justify-end">
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground tabular-nums">
                        <CalendarIcon className="size-3.5" />
                        <span>{formatearFecha(est.fecha)}</span>
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => solicitarEliminar(est)}
                        title="Eliminar estudio médico"
                      >
                        <Trash2Icon className="size-3.5" />
                        <span>Eliminar</span>
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="min-w-0">
                    <p className="text-sm leading-relaxed break-words whitespace-pre-wrap text-foreground/90 [overflow-wrap:anywhere]">
                      {est.descripcion}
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
                etiquetaSingular="estudio"
                etiquetaPlural="estudios"
                onPageChange={setPage}
                disabled={actualizando}
              />
            )}
          </>
        )}
      </div>

      {/* Diálogos */}
      <NuevoEstudioDialog
        open={estudioAbierto}
        fechaNacimiento={fechaNacimiento}
        onOpenChange={setEstudioAbierto}
        onGuardar={async (payload) => {
          await agregar(payload)
          onTotalCambio?.()
          toast.success('Estudio registrado correctamente')
        }}
      />

      <ConfirmarEliminacionDialog
        open={confirmacionAbierta}
        titulo="Eliminar estudio médico"
        descripcion={
          estudioAEliminar
            ? `¿Estás seguro de eliminar "${estudioAEliminar.titulo}"? Esta acción no se puede deshacer.`
            : ''
        }
        onOpenChange={setConfirmacionAbierta}
        onConfirmar={confirmarEliminacion}
      />
    </div>
  )
}
