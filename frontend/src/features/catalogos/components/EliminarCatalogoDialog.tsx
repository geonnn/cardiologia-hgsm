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
import { useBloqueoAccion } from '@/hooks/useBloqueoAccion'
import type { ItemCatalogo } from '../types'

interface EliminarCatalogoDialogProps {
  open: boolean
  /** Se conserva mientras el diálogo se cierra, para que el texto no cambie durante la animación. */
  item?: ItemCatalogo
  /** Por qué el backend puede rechazar la baja, ej. "No se puede eliminar una obra social asociada a una internación." */
  restriccion: string
  onOpenChange: (open: boolean) => void
  /** Elimina en la API. El diálogo se cierra al terminar, haya salido bien o no (el error lo muestra quien llama). */
  onConfirmar: (item: ItemCatalogo) => Promise<unknown>
}

/** Confirmación antes de eliminar un elemento del catálogo. */
export function EliminarCatalogoDialog({ open, item, restriccion, onOpenChange, onConfirmar }: EliminarCatalogoDialogProps) {
  const { ejecutando: eliminando, bloqueado, ejecutar } = useBloqueoAccion(open)

  const confirmar = () => {
    if (!item) return
    return ejecutar(async () => {
      try {
        await onConfirmar(item)
      } finally {
        onOpenChange(false)
      }
    }, 'siempre')
  }

  return (
    <AlertDialog open={open} onOpenChange={(abierto) => !eliminando && onOpenChange(abierto)}>
      <AlertDialogContent>
        <AlertDialogHeader>
                    <AlertDialogTitle className="text-lg font-extrabold wrap-anywhere text-primary">
            ¿Eliminar {item?.nombre}?
          </AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">
            Esta acción no se puede deshacer. {restriccion}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel size="lg" className="h-11 px-4" disabled={bloqueado}>
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            size="lg"
            className="h-11 px-4"
            disabled={bloqueado}
            onClick={(e) => {
              // Radix cierra el diálogo al hacer clic: se cierra recién cuando responde la API
              e.preventDefault()
              void confirmar()
            }}
          >
            {eliminando ? 'Eliminando…' : 'Eliminar'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
