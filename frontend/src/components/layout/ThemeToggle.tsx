import { ChevronsUpDownIcon, MonitorIcon, MoonIcon, SunIcon, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useTema, type PreferenciaTema } from '@/lib/tema'
import { cn } from '@/lib/utils'

interface OpcionTema {
  valor: PreferenciaTema
  etiqueta: string
  icono: LucideIcon
}

const OPCIONES_TEMA: ReadonlyArray<OpcionTema> = [
  { valor: 'sistema', etiqueta: 'Sistema', icono: MonitorIcon },
  { valor: 'claro', etiqueta: 'Claro', icono: SunIcon },
  { valor: 'oscuro', etiqueta: 'Oscuro', icono: MoonIcon },
]

interface ThemeToggleProps {
  /** `sidebar` se adapta al fondo oscuro de la barra lateral (expandida o colapsada); `outline` se usa sobre el fondo general (ej. Login). */
  variant?: 'outline' | 'sidebar'
  /** Indica si la sidebar está expandida (sólo aplica con `variant="sidebar"`). */
  open?: boolean
  className?: string
}

/** Selector desplegable de tema (Sistema por defecto, Claro u Oscuro). */
export function ThemeToggle({ variant = 'outline', open = true, className }: ThemeToggleProps) {
  const { preferencia, setTema } = useTema()
  const opcionActual =
    OPCIONES_TEMA.find((o) => o.valor === preferencia) ?? OPCIONES_TEMA[0]
  const IconoActual = opcionActual.icono
  const etiquetaAccesible = `Cambiar tema (actual: ${opcionActual.etiqueta})`

  const alSeleccionar = (valor: string) => {
    if (valor === 'sistema' || valor === 'claro' || valor === 'oscuro') {
      setTema(valor)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {variant === 'sidebar' ? (
          <button
            type="button"
            title={!open ? `Tema: ${opcionActual.etiqueta}` : undefined}
            aria-label={etiquetaAccesible}
            className={cn(
              'flex h-9 w-full items-center gap-3 rounded-lg px-3.5 text-[13px] font-medium text-sidebar-foreground/90 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none',
              !open && 'md:mx-auto md:size-9 md:justify-center md:gap-0 md:px-0',
              className,
            )}
          >
            <IconoActual className="size-4 shrink-0" aria-hidden="true" />
            <span className={cn('truncate', !open && 'md:hidden')}>Tema</span>
            <span
              className={cn(
                'ml-auto flex items-center gap-1 text-xs text-sidebar-foreground/65',
                !open && 'md:hidden',
              )}
            >
              <span>{opcionActual.etiqueta}</span>
              <ChevronsUpDownIcon className="size-3.5 opacity-80" aria-hidden="true" />
            </span>
          </button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={etiquetaAccesible}
            className={cn('gap-2 bg-card/80 backdrop-blur-xs', className)}
          >
            <IconoActual className="size-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{opcionActual.etiqueta}</span>
          </Button>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        side={variant === 'sidebar' ? (open ? 'top' : 'right') : 'bottom'}
        align={variant === 'sidebar' ? (open ? 'start' : 'end') : 'end'}
        sideOffset={variant === 'sidebar' && !open ? 8 : 6}
        className="w-48"
      >
        <DropdownMenuLabel className="text-xs">Apariencia</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={preferencia} onValueChange={alSeleccionar}>
          {OPCIONES_TEMA.map(({ valor, etiqueta, icono: Icono }) => (
            <DropdownMenuRadioItem key={valor} value={valor} className="cursor-pointer">
              <Icono className="size-4 text-muted-foreground" aria-hidden="true" />
              <span>{etiqueta}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
