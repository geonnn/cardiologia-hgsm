import { useState, type FormEvent } from 'react'
import { BedSingleIcon, CheckIcon, SearchIcon, ShieldAlertIcon, UserIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { MAX_LONGITUD_AISLAMIENTO } from '@/features/internaciones'
import { useApiQuery } from '@/hooks/useApiQuery'
import { useBloqueoAccion } from '@/hooks/useBloqueoAccion'
import { mensajeDeError } from '@/lib/api'
import { contieneSinTildes } from '@/lib/texto'
import { cn } from '@/lib/utils'
import { aCamas, listarCamasRequest, type BloquearCamaRequest, type CamaDto } from '../api/camasApi'
import type { Cama } from '../types'
import { ordenarCamas } from '../utils'

interface BloquearCamaDialogProps {
  open: boolean
  cama: Cama | undefined
  onOpenChange: (open: boolean) => void
  onConfirmar: (cama: Cama, payload: BloquearCamaRequest) => Promise<unknown>
}

type CamaOcupadaElegible = Cama & { paciente: NonNullable<Cama['paciente']> }

/** Diálogo para bloquear una cama disponible asociándola a una internación activa del mismo sector (RF-27). */
export function BloquearCamaDialog({
  open,
  cama,
  onOpenChange,
  onConfirmar,
}: BloquearCamaDialogProps) {
  if (!cama) return null

  const descripcionCama = `${cama.sector} #${cama.numero}`

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold text-primary">
            Bloquear cama {descripcionCama} por aislamiento
          </DialogTitle>
          <DialogDescription>
            Seleccioná la internación activa de <strong>{cama.sector}</strong> que requiere
            bloquear esta cama. Solo se muestran internaciones que aún no tienen otra cama bloqueada.
          </DialogDescription>
        </DialogHeader>

        <BloquearCamaForm
          key={cama.id}
          open={open}
          cama={cama}
          onConfirmar={async (payload) => {
            await onConfirmar(cama, payload)
            onOpenChange(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function BloquearCamaForm({
  open,
  cama,
  onConfirmar,
}: {
  open: boolean
  cama: Cama
  onConfirmar: (payload: BloquearCamaRequest) => Promise<void>
}) {
  const [reintento, setReintento] = useState(0)
  const [busqueda, setBusqueda] = useState('')
  const [internacionId, setInternacionId] = useState('')
  const [aislamiento, setAislamiento] = useState('')
  const [aislamientoEditado, setAislamientoEditado] = useState(false)
  const [errorSeleccion, setErrorSeleccion] = useState<string | null>(null)
  const [errorAislamiento, setErrorAislamiento] = useState<string | null>(null)
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const { ejecutando: bloqueando, ejecutar } = useBloqueoAccion(open)

  const ocupadasQuery = useApiQuery<CamaDto[], Cama[]>(
    listarCamasRequest({ sector: cama.sector, estado: 'ocupada' }),
    {
      select: aCamas,
      deps: [reintento],
      enabled: open,
      resetOnKeyChange: true,
    },
  )

  const cargando = ocupadasQuery.cargando && ocupadasQuery.data === undefined

  const elegibles: CamaOcupadaElegible[] = (ocupadasQuery.data ?? [])
    .filter(
      (item): item is CamaOcupadaElegible =>
        item.id !== cama.id && Boolean(item.paciente) && !item.paciente?.camaAislamientoId,
    )
    .sort(ordenarCamas)

  const filtradas = elegibles.filter((item) => {
    const p = item.paciente
    const texto = `${p.nombreCompleto} ${p.dni} ${item.sector} #${item.numero} ${item.numero} ${p.aislamiento ?? ''}`
    return contieneSinTildes(texto, busqueda)
  })

  const seleccionar = (item: CamaOcupadaElegible) => {
    setInternacionId(item.paciente.internacionId)
    setAislamiento(item.paciente.aislamiento ?? '')
    setAislamientoEditado(false)
    setErrorSeleccion(null)
    setErrorAislamiento(null)
    setErrorServidor(null)
  }

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (bloqueando) return
    setErrorServidor(null)

    let invalido = false
    if (!internacionId) {
      setErrorSeleccion('Seleccioná una internación activa para asociar el bloqueo.')
      invalido = true
    } else {
      setErrorSeleccion(null)
    }

    if (aislamiento.trim().length > MAX_LONGITUD_AISLAMIENTO) {
      setErrorAislamiento(`Máximo ${MAX_LONGITUD_AISLAMIENTO} caracteres.`)
      invalido = true
    } else {
      setErrorAislamiento(null)
    }

    if (invalido) return

    try {
      await ejecutar(
        () =>
          onConfirmar({
            internacionId,
            aislamiento: aislamientoEditado ? aislamiento.trim() : null,
          }),
        'en-exito',
      )
    } catch (err: unknown) {
      setErrorServidor(mensajeDeError(err))
    }
  }

  return (
    <form noValidate onSubmit={enviar} className="grid gap-4" aria-busy={bloqueando}>
      {errorServidor && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errorServidor}
        </div>
      )}

      <FieldGroup className="gap-4">
        <Field data-invalid={errorSeleccion ? true : undefined}>
          <FieldLabel>
            Internación activa en {cama.sector} <span className="text-destructive">*</span>
          </FieldLabel>

          {cargando ? (
            <div className="flex flex-col gap-2" aria-hidden="true">
              <div className="h-14 animate-pulse rounded-xl bg-muted" />
              <div className="h-14 animate-pulse rounded-xl bg-muted" />
              <div className="h-14 animate-pulse rounded-xl bg-muted" />
            </div>
          ) : ocupadasQuery.error ? (
            <Empty className="border-2 border-dashed py-6">
              <EmptyHeader>
                <EmptyTitle className="text-base font-bold">
                  No se pudieron cargar las internaciones
                </EmptyTitle>
                <EmptyDescription>{ocupadasQuery.error}</EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setReintento((v) => v + 1)}
                >
                  Reintentar
                </Button>
              </EmptyContent>
            </Empty>
          ) : elegibles.length === 0 ? (
            <Empty className="border-2 border-dashed py-6">
              <EmptyHeader>
                <EmptyTitle className="text-base font-bold">
                  No hay internaciones disponibles en {cama.sector}
                </EmptyTitle>
                <EmptyDescription>
                  No existen internaciones activas en {cama.sector} sin otra cama ya bloqueada por
                  aislamiento.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="flex flex-col gap-2">
              {elegibles.length > 5 && (
                <div className="relative">
                  <SearchIcon
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    placeholder="Buscar por paciente, DNI o cama…"
                    aria-label="Filtrar internaciones activas"
                    className="h-9 pl-9"
                  />
                </div>
              )}

              {filtradas.length === 0 ? (
                <p className="rounded-lg border border-dashed px-3 py-5 text-center text-sm text-muted-foreground">
                  Ninguna internación coincide con «{busqueda.trim()}».
                </p>
              ) : (
                <div
                  role="radiogroup"
                  aria-label={`Internaciones activas en ${cama.sector}`}
                  className="-m-1 flex max-h-64 flex-col gap-2 overflow-y-auto p-1"
                >
                  {filtradas.map((item) => {
                    const p = item.paciente
                    const seleccionada = internacionId === p.internacionId
                    return (
                      <button
                        key={p.internacionId}
                        type="button"
                        role="radio"
                        aria-checked={seleccionada}
                        onClick={() => seleccionar(item)}
                        className={cn(
                          'flex w-full items-start gap-3 rounded-xl border-[1.5px] p-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none',
                          seleccionada
                            ? 'border-primary bg-primary/5 shadow-[inset_0_0_0_1px_var(--primary)]'
                            : 'border-border bg-card hover:border-primary/40 hover:bg-muted/40',
                        )}
                      >
                        <span
                          className={cn(
                            'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border transition-colors',
                            seleccionada
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-muted-foreground/40 bg-background',
                          )}
                          aria-hidden="true"
                        >
                          {seleccionada && <CheckIcon className="size-3" strokeWidth={3} />}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex min-w-0 items-center gap-1.5 text-sm font-bold text-foreground">
                              <UserIcon className="size-3.5 shrink-0 text-muted-foreground" />
                              <span className="truncate">{p.nombreCompleto}</span>
                            </span>
                            <span className="inline-flex shrink-0 items-center gap-1 rounded bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary tabular-nums">
                              <BedSingleIcon className="size-3.5 shrink-0" aria-hidden="true" />
                              <span>
                                {item.sector} #{item.numero}
                              </span>
                            </span>
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground tabular-nums">
                            <span>DNI {p.dni}</span>
                            <span>·</span>
                            <span>{p.edad} años</span>
                            {p.aislamiento && (
                              <span className="inline-flex items-center gap-1 rounded bg-estado-aislamiento px-1.5 py-0.5 font-semibold text-estado-aislamiento-ink">
                                <ShieldAlertIcon className="size-3 shrink-0" aria-hidden="true" />
                                <span>{p.aislamiento}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {errorSeleccion && <FieldError>{errorSeleccion}</FieldError>}
        </Field>

        {elegibles.length > 0 && (
          <Field data-invalid={errorAislamiento ? true : undefined}>
            <FieldLabel htmlFor="bloquear-cama-aislamiento">Aislamiento (opcional)</FieldLabel>
            <Input
              id="bloquear-cama-aislamiento"
              maxLength={MAX_LONGITUD_AISLAMIENTO}
              className="h-10"
              disabled={!internacionId || bloqueando}
              value={aislamiento}
              onChange={(e) => {
                setAislamiento(e.target.value)
                setAislamientoEditado(true)
                if (errorAislamiento) setErrorAislamiento(null)
              }}
              aria-invalid={errorAislamiento ? true : undefined}
            />
            {errorAislamiento && <FieldError>{errorAislamiento}</FieldError>}
          </Field>
        )}
      </FieldGroup>

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" size="lg" className="h-10 px-4" disabled={bloqueando}>
            Cancelar
          </Button>
        </DialogClose>
        <Button
          type="submit"
          variant="brand"
          size="lg"
          className="h-10 px-4"
          disabled={bloqueando || cargando || elegibles.length === 0 || !internacionId}
        >
          {bloqueando ? 'Bloqueando…' : 'Bloquear cama'}
        </Button>
      </DialogFooter>
    </form>
  )
}
