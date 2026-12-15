import { TriangleAlertIcon } from 'lucide-react'
import { Badge, type BadgeProps } from '@/components/ui/badge'
import type { Manejo } from '../api/internacionesApi'

interface ManejoBadgeProps {
  manejo: Manejo
  sectorCama: Manejo
  estaActiva?: boolean
  size?: BadgeProps['size']
  className?: string
}

/** Badge de manejo de internación que se destaca cuando difiere del sector de la cama. */
export function ManejoBadge({
  manejo,
  sectorCama,
  estaActiva = true,
  size = 'default',
  className,
}: ManejoBadgeProps) {
  const difiereDelSector = manejo !== sectorCama

  return (
    <Badge
      variant={difiereDelSector ? 'warning' : 'surface'}
      size={size}
      title={
        difiereDelSector
          ? estaActiva
            ? `El manejo (${manejo}) difiere del sector de la cama (${sectorCama})`
            : `El manejo (${manejo}) difirió del sector de la cama (${sectorCama})`
          : undefined
      }
      className={className}
    >
      {difiereDelSector && <TriangleAlertIcon data-icon="inline-start" aria-hidden="true" />}
      Manejo {manejo}
    </Badge>
  )
}
