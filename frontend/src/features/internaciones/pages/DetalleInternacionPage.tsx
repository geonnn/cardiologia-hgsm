import { useState } from 'react'
import {
  ArrowLeftIcon,
  CheckSquareIcon,
  ClipboardListIcon,
  FileTextIcon,
  LogOutIcon,
  PencilIcon,
  PillIcon,
  UserIcon,
} from 'lucide-react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { DatoClaveValor, PageTitle } from '@/components/layout'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty'
import { formatearFechaHora, hoyIso } from '@/lib/fechas'
import { cn } from '@/lib/utils'
import { EditarInternacionDialog } from '../components/EditarInternacionDialog'
import { EvolucionesInternacionPanel } from '../components/EvolucionesInternacionPanel'
import { ManejoBadge } from '../components/ManejoBadge'
import { PanelInternacionActiva } from '../components/PanelInternacionActiva'
import { PendientesInternacionPanel } from '../components/PendientesInternacionPanel'
import { RegistrarAltaDialog } from '../components/RegistrarAltaDialog'
import { TratamientosInternacionPanel } from '../components/TratamientosInternacionPanel'
import { CONDICION_ALTA_POR_VALOR } from '../constants'
import { useInternacionDetalle } from '../hooks/useInternacionDetalle'

type TabInternacion = 'resumen' | 'evoluciones' | 'tratamientos' | 'pendientes'

const TABS_VALIDOS: ReadonlySet<TabInternacion> = new Set([
  'resumen',
  'evoluciones',
  'tratamientos',
  'pendientes',
])

const tabDesdeParam = (valor: string | null): TabInternacion =>
  valor && TABS_VALIDOS.has(valor as TabInternacion) ? (valor as TabInternacion) : 'resumen'

const MS_POR_DIA = 86_400_000

const calcularDiasEntre = (inicioIso: string, finIsoOHoy: string) => {
  const inicio = new Date(inicioIso)
  inicio.setHours(0, 0, 0, 0)
  const fin = finIsoOHoy.includes('T')
    ? new Date(finIsoOHoy)
    : new Date(`${finIsoOHoy}T00:00:00`)
  fin.setHours(0, 0, 0, 0)
  return Math.max(0, Math.round((fin.getTime() - inicio.getTime()) / MS_POR_DIA))
}

/** Vista operativa de una internación (activa o histórica): resumen, modificación/swap (RF-49) y alta (RF-50). */
export function DetalleInternacionPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [hoyStr] = useState(hoyIso)

  const desde = searchParams.get('desde')
  const pendienteDestacadoId = searchParams.get('pendienteId')
  const rutaVolver =
    desde === 'pacientes' ? '/pacientes' : desde === 'inicio' ? '/' : '/camas'
  const textoVolver =
    desde === 'pacientes'
      ? 'Volver a pacientes'
      : desde === 'inicio'
        ? 'Volver al inicio'
        : 'Volver a camas'

  const {
    internacion,
    cargandoInicial,
    actualizando,
    noEncontrado,
    error,
    totalEvoluciones,
    totalTratamientos,
    totalPendientes,
    recargar,
    recargarTotalEvoluciones,
    recargarTotalTratamientos,
    recargarTotalPendientes,
    modificar,
    darAlta,
  } = useInternacionDetalle(id)

  const tabUrl = searchParams.get('tab')
  const claveTab = `${id ?? ''}:${tabUrl ?? ''}`
  const [tabSeleccionado, setTabSeleccionado] = useState<{
    clave: string
    tab: TabInternacion
  }>(() => ({ clave: claveTab, tab: tabDesdeParam(tabUrl) }))
  const activeTab =
    tabSeleccionado.clave === claveTab ? tabSeleccionado.tab : tabDesdeParam(tabUrl)
  const setActiveTab = (tab: TabInternacion) => setTabSeleccionado({ clave: claveTab, tab })
  const [editarAbierto, setEditarAbierto] = useState(false)
  const [altaAbierta, setAltaAbierta] = useState(false)

  if (cargandoInicial) {
    return (
      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-4" aria-hidden="true">
        <div className="h-8 w-44 animate-pulse rounded-lg bg-muted" />
        <Card className="p-5">
          <div className="flex flex-col gap-3">
            <div className="h-6 w-72 animate-pulse rounded bg-muted" />
            <div className="h-4 w-96 max-w-full animate-pulse rounded bg-muted" />
          </div>
        </Card>
        <div className="grid grid-cols-1 gap-4 @[860px]/main:grid-cols-12">
          <Card className="h-56 animate-pulse bg-muted/40 @[860px]/main:col-span-7" />
          <Card className="h-56 animate-pulse bg-muted/40 @[860px]/main:col-span-5" />
        </div>
      </div>
    )
  }

  if (noEncontrado || (!internacion && !error)) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 py-8">
        <Empty className="border-2 border-dashed bg-card py-12">
          <EmptyHeader>
            <EmptyTitle className="font-extrabold">
              No se encontró la internación solicitada
            </EmptyTitle>
            <EmptyDescription>
              {desde === 'pacientes'
                ? 'Verificá el enlace o volvé al listado de pacientes.'
                : desde === 'inicio'
                  ? 'Verificá el enlace o volvé a la pantalla de inicio.'
                  : 'Verificá el enlace o volvé al mapa de camas.'}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="h-10 px-4"
              onClick={() => navigate(rutaVolver)}
            >
              <ArrowLeftIcon className="size-4" />
              <span>{textoVolver}</span>
            </Button>
          </EmptyContent>
        </Empty>
      </div>
    )
  }

  if (error && !internacion) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 py-8">
        <Empty className="border-2 border-dashed bg-card py-12">
          <EmptyHeader>
            <EmptyTitle className="font-extrabold">No se pudo cargar la internación</EmptyTitle>
            <EmptyDescription>{error}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent className="flex-row justify-center">
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="h-10 px-4"
              onClick={() => navigate(rutaVolver)}
            >
              <ArrowLeftIcon className="size-4" />
              <span>{textoVolver}</span>
            </Button>
            <Button
              type="button"
              variant="brand"
              size="lg"
              className="h-10 px-4"
              onClick={recargar}
            >
              Reintentar
            </Button>
          </EmptyContent>
        </Empty>
      </div>
    )
  }

  if (!internacion) return null

  const { paciente, cama } = internacion
  const condicionAlta = internacion.condicionAlta
    ? CONDICION_ALTA_POR_VALOR[internacion.condicionAlta]
    : null
  const diasEstadia = calcularDiasEntre(
    internacion.fechaInternacion,
    internacion.fechaFin ?? hoyStr,
  )
  const camaDescripcion = `${cama.sector} #${cama.numeroCama}`
  const camaAislamientoDescripcion = internacion.camaAislamiento
    ? `${internacion.camaAislamiento.sector} #${internacion.camaAislamiento.numeroCama}`
    : undefined
  const pacienteNombre = `${paciente.apellido}, ${paciente.nombre}`
  const textoEstadia =
    diasEstadia === 0 ? 'Ingresó hoy' : diasEstadia === 1 ? 'Hace 1 día' : `Hace ${diasEstadia} días`
  const partesAislamiento = [
    internacion.aislamiento ? `Aislamiento: ${internacion.aislamiento}` : null,
    camaAislamientoDescripcion
      ? internacion.estaActiva
        ? `Bloquea ${camaAislamientoDescripcion}`
        : `Bloqueó ${camaAislamientoDescripcion}`
      : null,
  ].filter(Boolean)
  const textoAislamiento = partesAislamiento.length > 0 ? partesAislamiento.join(' · ') : null

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-4">
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          <span>No se pudo actualizar la internación: {error}</span>
          <Button type="button" variant="outline" size="sm" onClick={recargar}>
            Reintentar
          </Button>
        </div>
      )}
      {/* Encabezado y navegación superior */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>Ficha de internación</PageTitle>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => navigate(rutaVolver)}>
            <ArrowLeftIcon className="size-4" />
            <span>{textoVolver}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate(`/pacientes/${paciente.id}`)}
          >
            <UserIcon className="size-4" />
            <span>Ver ficha del paciente</span>
          </Button>
        </div>
      </div>

      {/* Banner principal de la internación */}
      <Card
        aria-busy={actualizando}
        className={cn('gap-0 py-0 transition-opacity', actualizando && 'opacity-70')}
      >
        <CardContent className="flex flex-col gap-6 p-5 sm:px-6 @[840px]/main:flex-row @[840px]/main:items-start">
          {/* Columna izquierda: identidad del paciente y fechas de internación */}
          <div className="@container flex min-w-0 flex-1 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                <h2 className="text-xl font-extrabold tracking-tight break-words text-primary sm:text-2xl">
                  {pacienteNombre}
                </h2>
                <Badge variant="subtle" size="md" className="rounded-[7px] tabular-nums">
                  DNI {paciente.dni}
                </Badge>
              </div>

              {internacion.estaActiva && (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="h-auto min-h-10 max-w-full shrink-0 px-4 py-2 text-left font-semibold whitespace-normal"
                  onClick={() => setEditarAbierto(true)}
                >
                  <PencilIcon className="size-4" />
                  <span>Modificar internación / Cambiar cama</span>
                </Button>
              )}
            </div>

            <div className="h-px w-full bg-border" />

            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 @[420px]:grid-cols-2">
              <DatoClaveValor etiqueta="Sexo" valor={paciente.sexo} />
              <DatoClaveValor
                etiqueta="Fecha de ingreso"
                valor={formatearFechaHora(internacion.fechaInternacion)}
              />
              <DatoClaveValor etiqueta="Edad" valor={`${paciente.edad} años`} />
              {internacion.estaActiva || !internacion.fechaFin ? (
                <DatoClaveValor etiqueta="Estadía" valor={textoEstadia} />
              ) : (
                <DatoClaveValor
                  etiqueta="Fecha de egreso"
                  valor={`${formatearFechaHora(internacion.fechaFin)} (${diasEstadia === 0 ? 'mismo día' : diasEstadia === 1 ? '1 día' : `${diasEstadia} días`})`}
                />
              )}
            </dl>
          </div>

          {/* Panel derecho: estado de la internación, cama, aislamiento y alta */}
          {internacion.estaActiva ? (
            <PanelInternacionActiva
              internacion={internacion}
              accion={
                <Button
                  type="button"
                  variant="brand"
                  size="lg"
                  className="h-10 w-full px-4 font-semibold"
                  onClick={() => setAltaAbierta(true)}
                >
                  <LogOutIcon className="size-4" />
                  <span>Registrar alta</span>
                </Button>
              }
            />
          ) : (
            <div className="flex w-full shrink-0 flex-col gap-3 rounded-[10px] border border-border bg-muted/40 px-[18px] py-4 @[840px]/main:w-[320px] @[1040px]/main:w-[360px]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  Internación finalizada
                </p>
                <ManejoBadge
                  manejo={internacion.manejo}
                  sectorCama={cama.sector}
                  estaActiva={false}
                  size="sm"
                />
              </div>

              <p className="text-lg font-extrabold tracking-tight text-primary">
                Cama {camaDescripcion}
              </p>

              {condicionAlta && (
                <Badge
                  variant="secondary"
                  className={cn('w-fit font-semibold', condicionAlta.badgeClass)}
                >
                  {condicionAlta.label}
                </Badge>
              )}

              {textoAislamiento && (
                <Badge
                  variant="surface"
                  size="sm"
                  className="h-auto w-full justify-start gap-1.5 rounded-xl px-2.5 py-1.5 text-left leading-snug whitespace-normal text-muted-foreground"
                >
                  <span className="break-words">{textoAislamiento}</span>
                </Badge>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pestañas de la internación */}
      <div
        role="tablist"
        aria-label="Secciones de la internación"
        className="grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-muted/35 p-1.5 sm:flex sm:flex-wrap sm:gap-1 sm:rounded-none sm:border-0 sm:border-b sm:bg-transparent sm:p-0"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'resumen'}
          onClick={() => setActiveTab('resumen')}
          className={cn(
            'inline-flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold transition-colors sm:justify-start sm:gap-2 sm:rounded-none sm:border-b-2 sm:px-4 sm:py-2.5 sm:whitespace-nowrap',
            activeTab === 'resumen'
              ? 'bg-primary text-primary-foreground shadow-xs sm:border-primary sm:bg-transparent sm:text-primary sm:shadow-none'
              : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground sm:border-transparent sm:hover:bg-transparent',
          )}
        >
          <ClipboardListIcon className="size-4 shrink-0" />
          <span className="truncate">Resumen clínico</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'evoluciones'}
          onClick={() => setActiveTab('evoluciones')}
          className={cn(
            'inline-flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold transition-colors sm:justify-start sm:gap-2 sm:rounded-none sm:border-b-2 sm:px-4 sm:py-2.5 sm:whitespace-nowrap',
            activeTab === 'evoluciones'
              ? 'bg-primary text-primary-foreground shadow-xs sm:border-primary sm:bg-transparent sm:text-primary sm:shadow-none'
              : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground sm:border-transparent sm:hover:bg-transparent',
          )}
        >
          <FileTextIcon className="size-4 shrink-0" />
          <span className="truncate">Evolución</span>
          {totalEvoluciones !== undefined && (
            <Badge
              variant="secondary"
              className={cn(
                'h-5 shrink-0 px-1.5 text-xs tabular-nums sm:text-sm',
                activeTab === 'evoluciones' &&
                  'bg-primary-foreground/20 text-primary-foreground sm:bg-secondary sm:text-secondary-foreground',
              )}
            >
              {totalEvoluciones}
            </Badge>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'tratamientos'}
          onClick={() => setActiveTab('tratamientos')}
          className={cn(
            'inline-flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold transition-colors sm:justify-start sm:gap-2 sm:rounded-none sm:border-b-2 sm:px-4 sm:py-2.5 sm:whitespace-nowrap',
            activeTab === 'tratamientos'
              ? 'bg-primary text-primary-foreground shadow-xs sm:border-primary sm:bg-transparent sm:text-primary sm:shadow-none'
              : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground sm:border-transparent sm:hover:bg-transparent',
          )}
        >
          <PillIcon className="size-4 shrink-0" />
          <span className="truncate">Tratamientos</span>
          {totalTratamientos !== undefined && (
            <Badge
              variant="secondary"
              className={cn(
                'h-5 shrink-0 px-1.5 text-xs tabular-nums sm:text-sm',
                activeTab === 'tratamientos' &&
                  'bg-primary-foreground/20 text-primary-foreground sm:bg-secondary sm:text-secondary-foreground',
              )}
            >
              {totalTratamientos}
            </Badge>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'pendientes'}
          onClick={() => setActiveTab('pendientes')}
          className={cn(
            'inline-flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold transition-colors sm:justify-start sm:gap-2 sm:rounded-none sm:border-b-2 sm:px-4 sm:py-2.5 sm:whitespace-nowrap',
            activeTab === 'pendientes'
              ? 'bg-primary text-primary-foreground shadow-xs sm:border-primary sm:bg-transparent sm:text-primary sm:shadow-none'
              : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground sm:border-transparent sm:hover:bg-transparent',
          )}
        >
          <CheckSquareIcon className="size-4 shrink-0" />
          <span className="truncate">Pendientes</span>
          {totalPendientes !== undefined && (
            <Badge
              variant="secondary"
              className={cn(
                'h-5 shrink-0 px-1.5 text-xs tabular-nums sm:text-sm',
                activeTab === 'pendientes' &&
                  'bg-primary-foreground/20 text-primary-foreground sm:bg-secondary sm:text-secondary-foreground',
              )}
            >
              {totalPendientes}
            </Badge>
          )}
        </button>
      </div>

      {/* TAB 1: Resumen clínico */}
      {activeTab === 'resumen' && (
        <div className="grid grid-cols-1 gap-4 @[860px]/main:grid-cols-12">
          <Card className="@container gap-3.5 py-4 @[860px]/main:col-span-7">
            <CardHeader className="border-b pb-3">
              <CardTitle className="text-base font-bold text-primary">
                Motivos y cuadro de ingreso
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <span className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                  Motivos de internación
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {internacion.motivosInternacion.map((m) => (
                    <Badge key={m.id} variant="subtle" size="md">
                      {m.nombre}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                  Enfermedad actual
                </span>
                <div className="rounded-lg border bg-muted/30 p-3 text-sm leading-relaxed break-words whitespace-pre-wrap text-foreground [overflow-wrap:anywhere]">
                  {internacion.enfermedadActual}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 @[440px]:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                    Obra social
                  </span>
                  <span className="text-sm font-medium text-foreground">
                    {internacion.obraSocial?.nombre ?? (
                      <span className="font-normal text-muted-foreground">No informada</span>
                    )}
                  </span>
                </div>

                <div className="flex min-w-0 flex-col gap-1.5">
                  <span className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                    Aislamiento
                  </span>
                  {!internacion.aislamiento && !camaAislamientoDescripcion ? (
                    <span className="text-sm font-normal text-muted-foreground">Sin aislamiento</span>
                  ) : (
                    <div className="flex min-w-0 flex-col items-start gap-1.5">
                      {internacion.aislamiento && (
                        <span className="text-sm font-medium break-words text-foreground">
                          {internacion.aislamiento}
                        </span>
                      )}
                      {camaAislamientoDescripcion && (
                        <Badge
                          variant={internacion.estaActiva ? 'warning' : 'secondary'}
                          className={cn(
                            'h-auto max-w-full gap-1.5 rounded-xl px-2.5 py-1 text-left leading-snug whitespace-normal',
                            !internacion.estaActiva && 'font-semibold text-muted-foreground',
                          )}
                        >
                          <span className="break-words">
                            {internacion.estaActiva
                              ? `Bloquea cama ${camaAislamientoDescripcion} por aislamiento`
                              : `Cama bloqueada durante la internación: ${camaAislamientoDescripcion}`}
                          </span>
                        </Badge>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="gap-3.5 py-4 @[860px]/main:col-span-5">
            <CardHeader className="border-b pb-3">
              <CardTitle className="text-base font-bold text-primary">
                Información clínica complementaria
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                  Parámetros / Antropometría
                </span>
                <div className="rounded-lg border bg-muted/30 p-3 text-sm leading-relaxed break-words whitespace-pre-wrap text-foreground [overflow-wrap:anywhere]">
                  {internacion.parametrosAntropometria?.trim() || (
                    <span className="text-muted-foreground">Sin registros de antropometría.</span>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                  Tratamiento previo
                </span>
                <div className="rounded-lg border bg-muted/30 p-3 text-sm leading-relaxed break-words whitespace-pre-wrap text-foreground [overflow-wrap:anywhere]">
                  {internacion.tratamientoPrevio?.trim() || (
                    <span className="text-muted-foreground">No se registró tratamiento previo.</span>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                  Observaciones
                </span>
                <div className="rounded-lg border bg-muted/30 p-3 text-sm leading-relaxed break-words whitespace-pre-wrap text-foreground [overflow-wrap:anywhere]">
                  {internacion.observaciones?.trim() || (
                    <span className="text-muted-foreground">Sin observaciones registradas.</span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'evoluciones' && (
        <EvolucionesInternacionPanel
          internacionId={internacion.id}
          estaActiva={internacion.estaActiva}
          fechaIngresoIso={internacion.fechaInternacion}
          onTotalCambio={recargarTotalEvoluciones}
        />
      )}

      {activeTab === 'tratamientos' && (
        <TratamientosInternacionPanel
          internacionId={internacion.id}
          estaActiva={internacion.estaActiva}
          fechaIngresoIso={internacion.fechaInternacion}
          onTotalCambio={recargarTotalTratamientos}
        />
      )}

      {activeTab === 'pendientes' && (
        <PendientesInternacionPanel
          key={internacion.id}
          internacionId={internacion.id}
          estaActiva={internacion.estaActiva}
          pendienteDestacadoId={pendienteDestacadoId}
          onDestacadoConsumido={() => {
            setSearchParams(
              (prev) => {
                if (!prev.has('pendienteId')) return prev
                const next = new URLSearchParams(prev)
                next.delete('pendienteId')
                return next
              },
              { replace: true },
            )
          }}
          onTotalCambio={recargarTotalPendientes}
        />
      )}

      {/* Diálogos */}
      <EditarInternacionDialog
        open={editarAbierto}
        internacion={internacion}
        onOpenChange={setEditarAbierto}
        onGuardar={async (payload) => {
          await modificar(payload)
          toast.success('Internación actualizada correctamente')
        }}
      />

      <RegistrarAltaDialog
        open={altaAbierta}
        pacienteNombre={pacienteNombre}
        camaDescripcion={camaDescripcion}
        camaAislamientoDescripcion={internacion.estaActiva ? camaAislamientoDescripcion : undefined}
        fechaIngresoIso={internacion.fechaInternacion}
        onOpenChange={setAltaAbierta}
        onConfirmar={async (payload) => {
          await darAlta(payload)
          toast.success(
            camaAislamientoDescripcion
              ? `Egreso registrado. Las camas ${camaDescripcion} y ${camaAislamientoDescripcion} quedaron disponibles`
              : `Egreso registrado. La cama ${camaDescripcion} quedó disponible`,
          )
        }}
      />
    </div>
  )
}
