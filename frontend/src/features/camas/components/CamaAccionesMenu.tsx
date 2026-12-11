import { EllipsisVerticalIcon, Trash2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { ACCIONES_POR_ESTADO } from '../constants'
import type { AccionCama, Cama } from '../types'

interface CamaAccionesMenuProps {
  cama: Cama
  open: boolean
  onOpenChange: (open: boolean) => void
  onAccion: (cama: Cama, accion: AccionCama) => void
  triggerClassName?: string
}

/** Botón ⋮ con las acciones válidas para el estado actual de la cama. */
export function CamaAccionesMenu({ cama, open, onOpenChange, onAccion, triggerClassName }: CamaAccionesMenuProps) {
  const acciones: ReadonlyArray<AccionCama> =
    cama.estado === 'aislamiento' && cama.bloqueadaPor
      ? [
          { id: 'ver-internacion-bloqueo', label: 'Ver internación asociada' },
          ...ACCIONES_POR_ESTADO[cama.estado],
        ]
      : ACCIONES_POR_ESTADO[cama.estado]

  const accionesPrincipales = acciones.filter((accion) => accion.tone !== 'danger')
  const accionesPeligrosas = acciones.filter((accion) => accion.tone === 'danger')

  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label={`Acciones de la cama ${cama.numero} de ${cama.sector}`}
          className={cn(
            'size-11 rounded-full text-inherit hover:bg-black/10 hover:text-inherit dark:hover:bg-white/10',
            triggerClassName,
          )}
        >
          <EllipsisVerticalIcon className="size-[22px]" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-64">
        <DropdownMenuLabel>
          Cama {cama.numero} · {cama.sector}
        </DropdownMenuLabel>
        <DropdownMenuGroup>
          {accionesPrincipales.map((accion) => (
            <DropdownMenuItem
              key={accion.id}
              variant="default"
              // Resaltado visible al pasar el mouse o navegar con el teclado (el `accent` del tema casi no se distingue del fondo)
              className="min-h-11 cursor-pointer font-semibold transition-colors hover:bg-primary/10 hover:text-primary focus:bg-primary/10 focus:text-primary"
              onSelect={() => onAccion(cama, accion)}
            >
              {accion.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        {accionesPeligrosas.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              {accionesPeligrosas.map((accion) => (
                <DropdownMenuItem
                  key={accion.id}
                  variant="destructive"
                  className="min-h-11 cursor-pointer font-semibold transition-colors hover:bg-destructive/10 focus:bg-destructive/10"
                  onSelect={() => onAccion(cama, accion)}
                >
                  <Trash2Icon />
                  {accion.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
