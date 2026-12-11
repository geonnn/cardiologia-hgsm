import { BedSingleIcon, ExternalLinkIcon, ShieldAlertIcon, UserIcon } from 'lucide-react'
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
import { Button } from '@/components/ui/button'
import { useBloqueoAccion } from '@/hooks/useBloqueoAccion'
import type { Cama } from '../types'

interface DesbloquearCamaDialogProps {
  open: boolean
  cama: Cama | undefined
  onOpenChange: (open: boolean) => void
  onConfirmar: (cama: Cama) => Promise<unknown>
  onVerInternacion: (internacionId: string) => void
}

/** Diálogo de confirmación para desbloquear una cama en aislamiento (RF-28), informando qué internación la bloquea. */
export function DesbloquearCamaDialog({
  open,
  cama,
  onOpenChange,
  onConfirmar,
  onVerInternacion,
}: DesbloquearCamaDialogProps) {
  const { ejecutando: desbloqueando, bloqueado, ejecutar } = useBloqueoAccion(open)

  if (!cama) return null

  const { bloqueadaPor } = cama
  const descripcionCama = `${cama.sector} #${cama.numero}`

  const confirmar = () =>
    ejecutar(async () => {
      try {
        await onConfirmar(cama)
      } finally {
        onOpenChange(false)
      }
    }, 'siempre')

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => !desbloqueando && onOpenChange(next)}
    >
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-lg font-extrabold text-primary">
            ¿Desbloquear cama {descripcionCama}?
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="grid gap-3 text-left">
              {bloqueadaPor ? (
                <>
                  <p>
                    Esta cama está bloqueada por aislamiento desde una
                    internación activa:
                  </p>

                  <div className="grid gap-2 rounded-lg border border-amber-300 bg-estado-aislamiento/50 px-3.5 py-2.5 text-center text-sm text-estado-aislamiento-ink">
                    <div className="flex items-center justify-center gap-2 font-semibold">
                      <UserIcon className="size-4 shrink-0" />
                      <span>{bloqueadaPor.nombreCompleto}</span>
                    </div>
                    <div className="flex items-center justify-center gap-2 font-semibold">
                      <span className="inline-flex items-center gap-1">
                        <BedSingleIcon className="size-3.5 shrink-0" />
                        <span>
                          Internado en{" "}
                          <strong>
                            {bloqueadaPor.sectorCamaOrigen} #
                            {bloqueadaPor.numeroCamaOrigen}
                          </strong>
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center justify-center gap-2 font-semibold">
                      {bloqueadaPor.aislamiento && (
                        <span className="inline-flex items-center gap-1">
                          <ShieldAlertIcon className="size-3.5 shrink-0" />
                          <span>
                            Aislamiento:{" "}
                            <strong>{bloqueadaPor.aislamiento}</strong>
                          </span>
                        </span>
                      )}
                    </div>
                    <div className="flex justify-center">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-0.5 h-8 bg-background/80 text-sm font-semibold text-foreground"
                        disabled={bloqueado}
                        onClick={() => {
                          onOpenChange(false);
                          onVerInternacion(bloqueadaPor.internacionId);
                        }}
                      >
                        <ExternalLinkIcon className="size-3.5" />
                        <span>Ver internación</span>
                      </Button>
                    </div>
                  </div>

                  <p>
                    Al desbloquearla, la cama <strong>{descripcionCama}</strong>{" "}
                    pasará a estado <strong>Disponible</strong>, se desvinculará
                    de esa internación y se limpiará el aislamiento registrado
                    en ella.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    Esta cama fue bloqueada por aislamiento de forma manual y no
                    está asociada a ninguna internación activa.
                  </p>
                  <p>
                    Al confirmar, la cama <strong>{descripcionCama}</strong>{" "}
                    volverá a estado <strong>Disponible</strong> para nuevas
                    internaciones.
                  </p>
                </>
              )}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            size="lg"
            className="h-10 px-4"
            disabled={bloqueado}
          >
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            size="lg"
            className="h-10 px-4"
            disabled={bloqueado}
            onClick={(e) => {
              e.preventDefault();
              void confirmar();
            }}
          >
            {desbloqueando ? "Desbloqueando…" : "Desbloquear cama"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
