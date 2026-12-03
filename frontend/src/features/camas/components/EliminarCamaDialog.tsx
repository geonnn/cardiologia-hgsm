import { useState } from 'react'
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
import type { Cama } from '../types'

interface EliminarCamaDialogProps {
  open: boolean
  /** Se conserva mientras el diálogo se cierra, para que el texto no cambie durante la animación. */
  cama?: Cama
  onOpenChange: (open: boolean) => void
  /** Elimina en la API. El diálogo se cierra al terminar, haya salido bien o no (el error lo muestra quien llama). */
  onConfirmar: (cama: Cama) => Promise<unknown>
}

/** Confirmación explícita antes de eliminar una cama disponible o deshabilitada. */
export function EliminarCamaDialog({ open, cama, onOpenChange, onConfirmar }: EliminarCamaDialogProps) {
  const [eliminando, setEliminando] = useState(false)

  const descripcionCama = cama ? `${cama.sector} #${cama.numero}` : ''

  const confirmar = async () => {
    if (!cama) return
    setEliminando(true)
    try {
      await onConfirmar(cama)
    } finally {
      setEliminando(false)
      onOpenChange(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(abierto) => !eliminando && onOpenChange(abierto)}>
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-lg font-extrabold text-primary">
            ¿Eliminar cama {descripcionCama}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Esta cama dejará de aparecer en el censo y su número quedará disponible para futuras altas en el mismo
            sector. El historial de internaciones previas se conservará intacto. Esta acción no se puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel size="lg" className="h-11 px-4" disabled={eliminando}>
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            size="lg"
            className="h-11 px-4"
            disabled={eliminando}
            onClick={(e) => {
              // Radix cierra el diálogo al hacer clic: se cierra recién cuando responde la API
              e.preventDefault()
              void confirmar()
            }}
          >
            {eliminando ? 'Eliminando…' : 'Eliminar cama'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
