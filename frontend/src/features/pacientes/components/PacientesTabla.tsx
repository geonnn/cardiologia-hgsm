import type { CSSProperties, ReactNode } from 'react'
import { ClipboardListIcon, EyeIcon } from 'lucide-react'
import { Paginacion } from '@/components/layout'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatearFecha } from '@/lib/fechas'
import { cn } from '@/lib/utils'
import type { PacienteResumen } from '../api/pacientesApi'

const ALTURA_ENCABEZADO_PX = 44
const ALTURA_FILA_PX = 53

interface PacientesTablaProps {
  pacientes: ReadonlyArray<PacienteResumen>
  page: number
  pageSize?: number
  totalPages: number
  totalCount: number
  onPageChange: (page: number) => void
  onVerFicha: (paciente: PacienteResumen) => void
  onVerInternacion: (internacionId: string) => void
  empty?: ReactNode
}

/** Tabla paginada del padrón de pacientes (RF-26). */
export function PacientesTabla({
  pacientes,
  page,
  pageSize,
  totalPages,
  totalCount,
  onPageChange,
  onVerFicha,
  onVerInternacion,
  empty,
}: PacientesTablaProps) {
  if (pacientes.length === 0) return <>{empty}</>

  const esPaginaParcial = pageSize !== undefined && pacientes.length < pageSize
  const estiloContenedorTabla = pageSize
    ? ({ '--tabla-min-h': `${ALTURA_ENCABEZADO_PX + pageSize * ALTURA_FILA_PX}px` } as CSSProperties)
    : undefined

  return (
    <Card className="@container gap-0 overflow-hidden py-0">
      <div
        tabIndex={0}
        role="region"
        aria-label="Listado de pacientes"
        className="overflow-x-auto outline-none focus-visible:ring-2 focus-visible:ring-ring/50 [@media(min-height:760px)]:@[920px]/main:min-h-[var(--tabla-min-h)]"
        style={estiloContenedorTabla}
      >
        <table className="w-full min-w-[580px] table-fixed border-collapse text-left text-sm">
          <thead>
            <tr className="h-11 border-b bg-muted/70 text-sm font-semibold tracking-wide text-primary uppercase">
              <th className="w-[116px] py-2.5 pr-2 pl-3 whitespace-nowrap">DNI</th>
              <th className="px-2.5 py-2.5 whitespace-nowrap">Apellido y Nombre</th>
              <th className="hidden w-[98px] px-2 py-2.5 whitespace-nowrap @[700px]:table-cell">Sexo</th>
              <th className="w-[76px] px-2 py-2.5 whitespace-nowrap">Edad</th>
              <th className="hidden w-[100px] px-2 py-2.5 whitespace-nowrap @[780px]:table-cell">
                Registro
              </th>
              <th className="w-[244px] py-2.5 pr-3 pl-2 text-right whitespace-nowrap">Acciones</th>
            </tr>
          </thead>
          <tbody className={cn('divide-y', esPaginaParcial && 'border-b')}>
            {pacientes.map((p) => (
              <tr key={p.id} className="h-[53px] transition-colors hover:bg-muted/35">
                <td className="py-2.5 pr-2 pl-3 whitespace-nowrap">
                  <Badge
                    variant="secondary"
                    className="rounded-md bg-primary/10 px-2 text-sm font-semibold text-primary tabular-nums"
                  >
                    {p.dni}
                  </Badge>
                </td>
                <td
                  className="truncate px-2.5 py-2.5 font-semibold text-foreground"
                  title={`${p.apellido}, ${p.nombre}`}
                >
                  {p.apellido}, {p.nombre}
                </td>
                <td className="hidden px-2 py-2.5 whitespace-nowrap @[700px]:table-cell">
                  <Badge
                    variant="secondary"
                    className={cn(
                      'text-sm font-semibold',
                      p.sexo === 'Femenino'
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200'
                        : 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200',
                    )}
                  >
                    {p.sexo}
                  </Badge>
                </td>
                <td className="px-2 py-2.5 whitespace-nowrap tabular-nums">{p.edad} años</td>
                <td className="hidden px-2 py-2.5 whitespace-nowrap text-muted-foreground tabular-nums @[780px]:table-cell">
                  {p.fechaCarga ? formatearFecha(p.fechaCarga) : '—'}
                </td>
                <td className="py-2.5 pr-3 pl-2 text-right whitespace-nowrap">
                  <div className="inline-flex items-center justify-end gap-1.5">
                    {p.internacionActivaId && (
                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        className="font-semibold"
                        onClick={() => {
                          if (p.internacionActivaId) onVerInternacion(p.internacionActivaId)
                        }}
                        title="Ver ficha de la internación activa"
                      >
                        <ClipboardListIcon className="size-3.5" />
                        <span>Internación activa</span>
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onVerFicha(p)}
                      title="Ver historia clínica"
                    >
                      <EyeIcon className="size-3.5" />
                      <span>Ficha</span>
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pie de paginación */}
      <Paginacion
        page={page}
        totalPages={totalPages}
        totalCount={totalCount}
        etiquetaSingular="paciente"
        etiquetaPlural="pacientes"
        onPageChange={onPageChange}
        variante="tabla"
      />
    </Card>
  )
}

/** Filas skeleton mientras se cargan los pacientes por primera vez. */
export function PacientesTablaSkeleton({ filas = 10 }: { filas?: number }) {
  return (
    <Card className="gap-0 overflow-hidden py-0" aria-hidden="true">
      <div className="h-11 shrink-0 border-b bg-muted/70" />
      <div className="divide-y">
        {Array.from({ length: filas }, (_, i) => (
          <div key={i} className="flex h-[53px] items-center gap-4 px-4">
            <div className="h-5 w-20 animate-pulse rounded bg-muted" />
            <div
              className="h-4 flex-1 animate-pulse rounded bg-muted"
              style={{ maxWidth: `${35 + ((i * 19) % 35)}%` }}
            />
            <div className="h-5 w-16 animate-pulse rounded-full bg-muted" />
            <div className="h-4 w-14 animate-pulse rounded bg-muted" />
            <div className="ml-auto h-7 w-16 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
      <div className="h-[53px] shrink-0 border-t bg-muted/40" />
    </Card>
  )
}
