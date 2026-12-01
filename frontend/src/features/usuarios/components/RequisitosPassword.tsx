import { CheckIcon, CircleIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { REQUISITOS_PASSWORD } from '../validaciones'

/** Lista de requisitos de la contraseña que se van tildando mientras se escribe (validación en tiempo real). */
export function RequisitosPassword({ password, id }: { password: string; id?: string }) {
  return (
    <ul id={id} className="grid gap-1 text-[13px]" aria-label="Requisitos de la contraseña">
      {REQUISITOS_PASSWORD.map((requisito) => {
        const cumple = requisito.cumple(password)
        return (
          <li
            key={requisito.id}
            className={cn('flex items-center gap-1.5', cumple ? 'text-estado-disponible-ink' : 'text-muted-foreground')}
          >
            {cumple ? (
              <CheckIcon className="size-3.5" strokeWidth={3} aria-hidden="true" />
            ) : (
              <CircleIcon className="size-3" aria-hidden="true" />
            )}
            <span>
              {requisito.texto}
              <span className="sr-only">{cumple ? ' (cumplido)' : ' (pendiente)'}</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
