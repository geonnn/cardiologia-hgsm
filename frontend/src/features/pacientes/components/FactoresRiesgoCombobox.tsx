import { useId, useRef, useState } from 'react'
import { PlusIcon, XIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { contieneSinTildes } from '@/lib/texto'
import type { CatalogoOpcion } from './CatalogoCombobox'

interface FactoresRiesgoComboboxProps {
  label: string
  placeholder?: string
  options: ReadonlyArray<CatalogoOpcion>
  selectedIds: number[]
  onChange: (ids: number[]) => void
  /** Dirección preferida del desplegable (útil dentro de modales para no tapar el pie de acciones). */
  side?: 'top' | 'bottom'
}

/** Selector múltiple buscable para Factores de Riesgo Cardiovascular (RF-24 / RF-25). */
export function FactoresRiesgoCombobox({
  label,
  placeholder = 'Buscar y seleccionar factores…',
  options,
  selectedIds,
  onChange,
  side = 'bottom',
}: FactoresRiesgoComboboxProps) {
  const inputId = useId()
  const listboxId = useId()
  const [busqueda, setBusqueda] = useState('')
  const [abierto, setAbierto] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const seleccionadas = options.filter((opt) => selectedIds.includes(opt.id))
  const disponibles = options.filter(
    (opt) => !selectedIds.includes(opt.id) && contieneSinTildes(opt.nombre, busqueda),
  )

  return (
    <Field className="gap-2">
      <FieldLabel htmlFor={inputId}>{label}</FieldLabel>

      {seleccionadas.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {seleccionadas.map((opt) => (
            <Badge
              key={opt.id}
              variant="secondary"
              className="h-7 gap-1 border border-primary/20 bg-primary/10 px-2.5 text-sm font-semibold text-primary"
            >
              <span>{opt.nombre}</span>
              <button
                type="button"
                onClick={() => onChange(selectedIds.filter((item) => item !== opt.id))}
                title={`Quitar ${opt.nombre}`}
                aria-label={`Quitar ${opt.nombre}`}
                className="rounded-full p-0.5 hover:bg-primary/15"
              >
                <XIcon className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      <Popover open={abierto} onOpenChange={setAbierto}>
        <PopoverAnchor asChild>
          <Input
            ref={inputRef}
            id={inputId}
            type="text"
            role="combobox"
            aria-expanded={abierto}
            aria-controls={listboxId}
            aria-autocomplete="list"
            autoComplete="off"
            placeholder={seleccionadas.length === 0 ? placeholder : 'Buscar más factores…'}
            value={busqueda}
            onFocus={() => setAbierto(true)}
            onClick={() => setAbierto(true)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && abierto) {
                e.preventDefault()
                e.stopPropagation()
                setAbierto(false)
              }
            }}
            onChange={(e) => {
              setBusqueda(e.target.value)
              setAbierto(true)
            }}
            className="h-10 bg-card"
          />
        </PopoverAnchor>

        <PopoverContent
          side={side}
          align="start"
          collisionPadding={8}
          onOpenAutoFocus={(e) => e.preventDefault()}
          onInteractOutside={(e) => {
            if (inputRef.current?.contains(e.target as Node)) e.preventDefault()
          }}
          className="w-(--radix-popover-trigger-width) gap-0 p-1"
        >
          <div
            id={listboxId}
            role="listbox"
            aria-label={label}
            className="flex max-h-52 flex-col overflow-y-auto"
          >
            {disponibles.length > 0 ? (
              disponibles.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="option"
                  aria-selected={false}
                  className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors hover:bg-muted hover:text-primary"
                  onClick={() => {
                    onChange([...selectedIds, opt.id])
                    setBusqueda('')
                    setAbierto(false)
                  }}
                >
                  <span>{opt.nombre}</span>
                  <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                    <PlusIcon className="size-3" />
                    Agregar
                  </span>
                </button>
              ))
            ) : (
              <p className="px-2.5 py-2 text-center text-sm text-muted-foreground">
                {options.length > 0 && options.length === selectedIds.length
                  ? 'Todas las opciones han sido seleccionadas'
                  : 'No se encontraron coincidencias'}
              </p>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </Field>
  )
}
