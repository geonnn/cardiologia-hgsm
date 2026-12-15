import { useState } from 'react'
import { BedSingleIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ESTADO_CONFIG } from '../constants'
import type { AccionCama, Cama } from '../types'
import { CamaAccionesMenu } from './CamaAccionesMenu'
import { EstadoBadge } from './EstadoBadge'
import { PacienteResumen } from './PacienteResumen'

/** Achica el número de cama cuando tiene muchos dígitos para que conviva con el badge de estado. */
const tamanioNumero = (numero: number) => {
  const digitos = String(numero).length
  if (digitos <= 3) return 'text-[30px]'
  if (digitos <= 5) return 'text-2xl'
  return 'text-xl'
}

interface CamaCardProps {
  cama: Cama
  /** Clic en una tarjeta con paciente. */
  onAbrirFicha: (cama: Cama) => void
  /** Clic en una tarjeta disponible para iniciar internación directa. */
  onIniciarInternacion: (cama: Cama) => void
  onAccion: (cama: Cama, accion: AccionCama) => void
}

/**
 * Tarjeta de una cama.
 * - Ocupada: clic abre la ficha de internación.
 * - Disponible: clic abre directamente el formulario de nueva internación con la cama seleccionada.
 * - Aislamiento / Deshabilitada: clic despliega el menú de acciones.
 */
export function CamaCard({ cama, onAbrirFicha, onIniciarInternacion, onAccion }: CamaCardProps) {
  const [menuAbierto, setMenuAbierto] = useState(false)
  const { numero, sector, estado, paciente } = cama
  const config = ESTADO_CONFIG[estado]
  const esDisponible = estado === 'disponible'
  const difiereManejo = Boolean(paciente && paciente.manejo !== sector)

  return (
    <article
      className={cn(
        "relative isolate flex min-h-0 flex-col gap-2.5 rounded-2xl p-3.5 ring-1 ring-black/10 transition-[transform,box-shadow] duration-150 hover:shadow-[0_8px_20px_-8px_rgba(23,22,21,0.22)] motion-safe:hover:-translate-y-0.5 has-[>[data-card-trigger]:focus-visible]:ring-3 has-[>[data-card-trigger]:focus-visible]:ring-ring/50 sm:min-h-60 dark:ring-white/10 dark:hover:shadow-[0_10px_24px_-8px_rgba(0,0,0,0.65)]",
        config.cardClass,
      )}
      aria-label={
        difiereManejo && paciente
          ? `Cama ${numero} de ${sector}, manejo ${paciente.manejo}`
          : `Cama ${numero} de ${sector}`
      }
    >
      {/* Botón overlay que cubre toda la tarjeta; los controles propios (menú ⋮ y +X) se elevan con z-10 */}
      <button
        type="button"
        data-card-trigger=""
        className="absolute inset-0 z-1 rounded-2xl focus-visible:outline-none"
        aria-label={
          paciente
            ? difiereManejo
              ? `Abrir ficha de ${paciente.nombreCompleto}, manejo ${paciente.manejo} en cama de ${sector}`
              : `Abrir ficha de ${paciente.nombreCompleto}`
            : esDisponible
              ? `Iniciar internación en la cama ${numero} de ${sector}`
              : `Ver acciones de la cama ${numero}`
        }
        onClick={() => {
          if (paciente) onAbrirFicha(cama);
          else if (esDisponible) onIniciarInternacion(cama);
          else setMenuAbierto(true);
        }}
      />

      <header className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <div className="flex min-w-0 items-baseline gap-1.5">
          <span className="text-sm font-bold tracking-wide uppercase opacity-80">
            {sector}
          </span>
          <span
            className={cn(
              "leading-none font-extrabold tracking-tight break-all tabular-nums",
              tamanioNumero(numero),
            )}
          >
            {numero}
          </span>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <EstadoBadge estado={estado} />
          <CamaAccionesMenu
            cama={cama}
            open={menuAbierto}
            onOpenChange={setMenuAbierto}
            onAccion={onAccion}
            triggerClassName="relative z-10 -mr-1.5 size-10"
          />
        </div>
      </header>

      {paciente ? (
        <PacienteResumen paciente={paciente} sectorCama={sector} />
      ) : estado === "aislamiento" && cama.bloqueadaPor ? (
        <div className="mt-auto flex flex-col gap-2 rounded-xl bg-white/70 p-3 text-estado-aislamiento-ink shadow-[inset_0_0_0_1px_rgba(100,67,0,0.12)] dark:bg-black/25 dark:shadow-[inset_0_0_0_1px_rgba(217,191,130,0.15)]">
          <p className="text-sm leading-snug">
            <span className="font-semibold opacity-80">Aislamiento: </span>
            <strong className="font-bold">
              {cama.bloqueadaPor.aislamiento || config.nota}
            </strong>
          </p>
          <div className="flex flex-col gap-1 border-t border-estado-aislamiento-ink/15 pt-2 text-sm">
            <p className="font-medium opacity-90">
              Bloqueada por{" "}
              <strong className="font-semibold">
                {cama.bloqueadaPor.nombreCompleto}
              </strong>
            </p>
            <p className="inline-flex w-fit items-center gap-1.5 rounded bg-estado-aislamiento/70 px-2 py-0.5 font-bold whitespace-nowrap dark:bg-estado-aislamiento">
              <BedSingleIcon className="size-4 shrink-0" aria-hidden="true" />
              <span>
                {cama.bloqueadaPor.sectorCamaOrigen} #
                {cama.bloqueadaPor.numeroCamaOrigen}
              </span>
            </p>
          </div>
        </div>
      ) : esDisponible ? (
        <div className="mt-auto flex items-center justify-between gap-2 rounded-xl bg-white/60 px-3 py-2.5 text-sm font-semibold text-estado-disponible-ink shadow-[inset_0_0_0_1px_rgba(18,74,36,0.12)] dark:bg-black/25 dark:shadow-[inset_0_0_0_1px_rgba(159,199,174,0.15)]">
          <span>{config.nota}</span>
        </div>
      ) : (
        <div className="mt-auto rounded-xl bg-white/50 px-3 py-2.5 text-sm font-semibold text-estado-deshabilitada-ink shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-black/25 dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]">
          {config.nota}
        </div>
      )}
    </article>
  );
}
