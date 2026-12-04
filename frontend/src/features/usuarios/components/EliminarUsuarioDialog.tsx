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
import type { Usuario } from '../api/usuariosApi'

interface EliminarUsuarioDialogProps {
  open: boolean
  /** Se conserva mientras el diálogo se cierra, para que el texto no cambie durante la animación. */
  usuario?: Usuario
  onOpenChange: (open: boolean) => void
  /** Elimina en la API. El diálogo se cierra al terminar, haya salido bien o no (el error lo muestra quien llama). */
  onConfirmar: (usuario: Usuario) => Promise<unknown>
}

/** RF-09 — Confirmación explícita antes de eliminar un usuario. */
export function EliminarUsuarioDialog({ open, usuario, onOpenChange, onConfirmar }: EliminarUsuarioDialogProps) {
  const { ejecutando: eliminando, bloqueado, ejecutar } = useBloqueoAccion(open)

  const confirmar = () => {
    if (!usuario) return
    return ejecutar(async () => {
      try {
        await onConfirmar(usuario)
      } finally {
        onOpenChange(false)
      }
    }, 'siempre')
  }

  return (
    <AlertDialog open={open} onOpenChange={(abierto) => !eliminando && onOpenChange(abierto)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-lg font-extrabold break-words text-primary">
            ¿Eliminar a {usuario?.nombre} {usuario?.apellido}?
          </AlertDialogTitle>
          <AlertDialogDescription className="break-words">
            {usuario?.email} ya no podrá iniciar sesión y dejará de aparecer en el listado. Esta acción no se puede
            deshacer.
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
            {eliminando ? 'Eliminando…' : 'Eliminar usuario'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
