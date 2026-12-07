import { FilterIcon, SearchIcon } from 'lucide-react'
import { DatePicker } from '@/components/form/DatePicker'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { esRangoFechasInvalido } from '@/lib/fechas'
import type { OrdenUsuarios } from '../api/usuariosApi'

type CriterioOrdenUsuarios = 'apellido' | 'fechaCarga'

const DIRECCIONES_POR_CRITERIO: Record<
  CriterioOrdenUsuarios,
  ReadonlyArray<{ value: 'asc' | 'desc'; label: string }>
> = {
  apellido: [
    { value: 'asc', label: 'A → Z' },
    { value: 'desc', label: 'Z → A' },
  ],
  fechaCarga: [
    { value: 'desc', label: 'Más reciente primero' },
    { value: 'asc', label: 'Más antiguo primero' },
  ],
}

const combinarOrdenUsuarios = (
  criterio: CriterioOrdenUsuarios,
  descendente: boolean,
): OrdenUsuarios =>
  criterio === 'fechaCarga'
    ? descendente
      ? 'FechaCargaDesc'
      : 'FechaCargaAsc'
    : descendente
      ? 'ApellidoDesc'
      : 'ApellidoAsc'

interface UsuariosFiltrosProps {
  nombre: string
  onNombreChange: (valor: string) => void
  apellido: string
  onApellidoChange: (valor: string) => void
  email: string
  onEmailChange: (valor: string) => void
  orden: OrdenUsuarios
  onOrdenChange: (valor: OrdenUsuarios) => void
  fechaDesde: string
  onFechaDesdeChange: (valor: string) => void
  fechaHasta: string
  onFechaHastaChange: (valor: string) => void
  tieneFiltrosActivos: boolean
  onLimpiar: () => void
}

/** Búsqueda combinada (RF-08.3), orden (RF-08.1) y rango de fecha de carga (RF-08.2) de usuarios. */
export function UsuariosFiltros(props: UsuariosFiltrosProps) {
  const rangoInvalido = esRangoFechasInvalido(props.fechaDesde, props.fechaHasta)
  const criterioOrden: CriterioOrdenUsuarios =
    props.orden === 'FechaCargaAsc' || props.orden === 'FechaCargaDesc' ? 'fechaCarga' : 'apellido'
  const ordenDescendente = props.orden === 'ApellidoDesc' || props.orden === 'FechaCargaDesc'

  return (
    <search aria-label="Filtros de usuarios">
      <Card className="gap-4 py-4">
        <CardHeader className="flex flex-row items-center justify-between gap-2 border-b pb-3">
          <CardTitle className="flex h-6 min-w-0 items-center gap-2 text-sm font-bold text-primary">
            <FilterIcon className="size-4 shrink-0" />
            <span className="truncate">Búsqueda, filtros y orden</span>
          </CardTitle>
          {props.tieneFiltrosActivos && (
            <Button
              type="button"
              variant="link"
              size="xs"
              onClick={props.onLimpiar}
              className="h-6 border-0 p-0 text-sm font-semibold text-brand"
            >
              Limpiar
            </Button>
          )}
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          {/* Búsqueda combinada (RF-08.3): cada campo es opcional y se combinan */}
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-sm font-semibold text-primary">Buscar usuario</legend>
            <CampoBusqueda id="usuarios-buscar-apellido" label="Apellido" value={props.apellido} onChange={props.onApellidoChange} />
            <CampoBusqueda id="usuarios-buscar-nombre" label="Nombre" value={props.nombre} onChange={props.onNombreChange} />
            <CampoBusqueda
              id="usuarios-buscar-email"
              label="Correo electrónico"
              value={props.email}
              onChange={props.onEmailChange}
            />
          </fieldset>

          {/* Orden (RF-08.1) */}
          <Field className="gap-1.5">
            <FieldLabel htmlFor="usuarios-orden" className="text-sm font-semibold text-primary">
              Ordenar por
            </FieldLabel>
            <div className="flex flex-col gap-2">
              <Select
                value={criterioOrden}
                onValueChange={(v) => {
                  const nuevoCriterio = v as CriterioOrdenUsuarios
                  props.onOrdenChange(
                    combinarOrdenUsuarios(nuevoCriterio, nuevoCriterio === 'fechaCarga'),
                  )
                }}
              >
                <SelectTrigger id="usuarios-orden" size="sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="apellido">Alfabético (apellido y nombre)</SelectItem>
                  <SelectItem value="fechaCarga">Fecha de carga</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={ordenDescendente ? 'desc' : 'asc'}
                onValueChange={(v) =>
                  props.onOrdenChange(combinarOrdenUsuarios(criterioOrden, v === 'desc'))
                }
              >
                <SelectTrigger aria-label="Dirección de ordenamiento" size="sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DIRECCIONES_POR_CRITERIO[criterioOrden].map((opcion) => (
                    <SelectItem key={opcion.value} value={opcion.value}>
                      {opcion.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </Field>

          {/* Rango de fecha de carga (RF-08.2) */}
          <Field className="gap-1.5" data-invalid={rangoInvalido ? true : undefined}>
            <FieldLabel className="text-sm font-semibold text-primary">Fecha de carga</FieldLabel>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">Desde</span>
                <DatePicker
                  aria-label="Fecha de carga desde"
                  value={props.fechaDesde}
                  max={props.fechaHasta || undefined}
                  onChange={props.onFechaDesdeChange}
                  aria-invalid={rangoInvalido ? true : undefined}
                  className="h-9 bg-card"
                  align="start"
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">Hasta</span>
                <DatePicker
                  aria-label="Fecha de carga hasta"
                  value={props.fechaHasta}
                  min={props.fechaDesde || undefined}
                  onChange={props.onFechaHastaChange}
                  aria-invalid={rangoInvalido ? true : undefined}
                  className="h-9 bg-card"
                  align="end"
                />
              </div>
            </div>
            {rangoInvalido && <FieldError>La fecha "desde" no puede ser posterior a la fecha "hasta".</FieldError>}
          </Field>
        </CardContent>
      </Card>
    </search>
  )
}

function CampoBusqueda({
  id,
  label,
  value,
  onChange,
}: {
  id: string
  label: string
  value: string
  onChange: (valor: string) => void
}) {
  return (
    <div className="relative">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        id={id}
        type="search"
        aria-label={`Buscar por ${label.toLowerCase()}`}
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 bg-card pl-8 text-sm"
      />
    </div>
  )
}
