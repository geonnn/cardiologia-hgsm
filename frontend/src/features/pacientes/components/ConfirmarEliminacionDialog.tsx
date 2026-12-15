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

interface ConfirmarEliminacionDialogProps {
  open: boolean
  titulo: string
  descripcion: string
  onOpenChange: (open: boolean) => void
  onConfirmar: () => Promise<unknown>
}

/** Diálogo de confirmación destructiva (reemplaza `window.confirm` para contactos y estudios). */
export function ConfirmarEliminacionDialog({
  open,
  titulo,
  descripcion,
  onOpenChange,
  onConfirmar,
}: ConfirmarEliminacionDialogProps) {
  const { ejecutando: eliminando, bloqueado, ejecutar } = useBloqueoAccion(open)

  const confirmar = () =>
    ejecutar(async () => {
      try {
        await onConfirmar()
      } finally {
        onOpenChange(false)
      }
    }, 'siempre')

  return (
    <AlertDialog open={open} onOpenChange={(next) => !eliminando && onOpenChange(next)}>
      <AlertDialogContent>
        <AlertDialogHeader>
                    <AlertDialogTitle className="text-lg font-extrabold wrap-anywhere text-primary">
            {titulo}
          </AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">{descripcion}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel size="lg" className="h-10 px-4" disabled={bloqueado}>
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            size="lg"
            className="h-10 px-4"
            disabled={bloqueado}
            onClick={(e) => {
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
