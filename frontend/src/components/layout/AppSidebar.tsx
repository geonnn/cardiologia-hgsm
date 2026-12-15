import { useState } from 'react'
import {
  BedSingleIcon,
  Building2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClipboardListIcon,
  ClipboardPlusIcon,
  HeartPulseIcon,
  HomeIcon,
  LogOutIcon,
  StethoscopeIcon,
  UserCogIcon,
  UserIcon,
  UserPlusIcon,
  UsersIcon,
  type LucideIcon,
} from 'lucide-react'
import { NavLink, useLocation } from 'react-router'
import logoImg from '@/assets/logo-icono.webp'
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
import { cerrarSesion } from '@/features/auth/api/authApi'
import { useBloqueoAccion } from '@/hooks/useBloqueoAccion'
import { esAdministrador, useSesion } from '@/lib/sesion'
import { cn } from '@/lib/utils'
import { ThemeToggle } from './ThemeToggle'

interface AppSidebarProps {
  open: boolean
  onToggle: () => void
  onNavigate?: () => void
}

type NavItem = {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
  /** Rutas hijas con acceso propio en la sidebar que no deben marcar este ítem como activo. */
  exclude?: ReadonlyArray<string>
}

/** Vistas principales del servicio: arriba y destacadas. */
const NAV_PRINCIPAL: ReadonlyArray<NavItem> = [
  { to: '/', label: 'Inicio', icon: HomeIcon, end: true },
  { to: '/camas', label: 'Mapa de camas', icon: BedSingleIcon },
  { to: '/pacientes', label: 'Pacientes', icon: UsersIcon, exclude: ['/pacientes/nuevo'] },
]

/** Catálogos (datos de referencia): abajo y más discretos. */
const NAV_CATALOGOS: ReadonlyArray<NavItem> = [
  { to: '/obras-sociales', label: 'Obras sociales', icon: Building2Icon },
  { to: '/tipos-estudio', label: 'Tipos de estudio', icon: ClipboardListIcon },
  { to: '/motivos-internacion', label: 'Motivos de internación', icon: StethoscopeIcon },
  { to: '/factores-de-riesgo', label: 'Factores de riesgo', icon: HeartPulseIcon },
]

/** Navegación del administrador: sólo la gestión de usuarios. */
const NAV_ADMINISTRADOR: ReadonlyArray<NavItem> = [
  { to: '/usuarios', label: 'Usuarios', icon: UserCogIcon },
]

/** Barra lateral de navegación principal (colapsable a riel de íconos en desktop y drawer en mobile). */
export function AppSidebar({ open, onToggle, onNavigate }: AppSidebarProps) {
  const { pathname, search } = useLocation()
  const usuario = useSesion()?.usuario
  // El administrador sólo ve la gestión de usuarios; el resto del personal, las funciones asistenciales
  const admin = esAdministrador(usuario)
  const desdeEnRutaActual =
    pathname === '/internaciones/nueva' || pathname === '/pacientes/nuevo'
      ? new URLSearchParams(search).get('desde')
      : null
  const nuevaInternacionTo =
    pathname === '/' || (pathname === '/internaciones/nueva' && desdeEnRutaActual === 'inicio')
      ? '/internaciones/nueva?desde=inicio'
      : pathname === '/pacientes' ||
          (pathname === '/internaciones/nueva' && desdeEnRutaActual === 'pacientes')
        ? '/internaciones/nueva?desde=pacientes'
        : '/internaciones/nueva'
  const nuevoPacienteTo =
    pathname === '/' || (pathname === '/pacientes/nuevo' && desdeEnRutaActual === 'inicio')
      ? '/pacientes/nuevo?desde=inicio'
      : pathname === '/camas' || (pathname === '/pacientes/nuevo' && desdeEnRutaActual === 'camas')
        ? '/pacientes/nuevo?desde=camas'
        : '/pacientes/nuevo'
  const [confirmarSalidaAbierto, setConfirmarSalidaAbierto] = useState(false)
  const {
    ejecutando: cerrandoSesion,
    bloqueado: bloqueoSalida,
    ejecutar: ejecutarSalida,
  } = useBloqueoAccion(confirmarSalidaAbierto)

  // RF-04: cerrarSesion marca salida explícita para que RequireAuth redirija a /login sin conservar state.desde
  const confirmarSalida = () =>
    ejecutarSalida(async () => {
      try {
        await cerrarSesion()
      } catch {
        // La sesión local ya se borró; si la API no respondió, igual se sale
      } finally {
        setConfirmarSalidaAbierto(false)
      }
    }, 'siempre')

  return (
    <>
      <aside
      aria-label="Navegación principal"
      className={cn(
        'fixed inset-y-0 left-0 z-40 flex h-full w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground shadow-md select-none transition-[transform,width,opacity] duration-200 ease-out md:static md:translate-x-0 md:opacity-100 dark:border-r dark:border-border',
        open
          ? 'translate-x-0 opacity-100 md:w-64'
          : 'pointer-events-none invisible -translate-x-full opacity-0 md:pointer-events-auto md:visible md:w-16',
      )}
    >
      {/* Identidad del Servicio y botón de colapsar/expandir */}
      <div
        className={cn(
          'flex h-[76px] shrink-0 items-center gap-3 border-b border-white/15 px-4',
          !open && 'md:justify-center md:gap-0 md:px-2',
        )}
      >
        <img
          src={logoImg}
          alt="Logo Cardiología Hospital San Martín"
          className={cn(
            'size-10 shrink-0 rounded-lg bg-white object-cover',
            !open && 'md:hidden',
          )}
        />
        <div className={cn('min-w-0 flex-1', !open && 'md:hidden')}>
          <p className="truncate text-base font-extrabold tracking-tight text-white">Cardiología</p>
          <p className="truncate text-xs text-sidebar-foreground/75">Hosp. Gral. San Martín</p>
        </div>
        <button
          type="button"
          onClick={onToggle}
          title={open ? 'Ocultar panel lateral' : 'Mostrar panel lateral'}
          aria-label={open ? 'Ocultar panel lateral' : 'Mostrar panel lateral'}
          aria-expanded={open}
          className="grid size-8 shrink-0 place-items-center rounded-md border border-white/20 text-sidebar-foreground/85 transition-colors hover:bg-white/15 hover:text-white"
        >
          {open ? (
            <ChevronLeftIcon className="size-4" />
          ) : (
            <ChevronRightIcon className="size-4" />
          )}
        </button>
      </div>

      {/* Acciones rápidas globales */}
      {!admin && (
        <div className={cn('flex flex-col gap-2 px-3 pt-4', !open && 'md:px-2')}>
          <NavLink
            to={nuevaInternacionTo}
            onClick={onNavigate}
            title={!open ? 'Nueva internación' : undefined}
            aria-label="Nueva internación"
            className={({ isActive }) =>
              cn(
                'flex h-10 items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-bold shadow-xs transition-colors focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none',
                !open && 'md:mx-auto md:size-10 md:px-0',
                isActive
                  ? 'bg-brand text-brand-foreground'
                  : 'bg-white text-sidebar hover:bg-white/90 dark:border dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/15',
              )
            }
          >
            <ClipboardPlusIcon className="size-5 shrink-0" />
            <span className={cn('truncate', !open && 'md:hidden')}>Nueva internación</span>
          </NavLink>

          <NavLink
            to={nuevoPacienteTo}
            onClick={onNavigate}
            title={!open ? 'Nuevo paciente' : undefined}
            aria-label="Nuevo paciente"
            className={({ isActive }) =>
              cn(
                'flex h-10 items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-bold shadow-xs transition-colors focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none',
                !open && 'md:mx-auto md:size-10 md:px-0',
                isActive
                  ? 'bg-brand text-brand-foreground'
                  : 'bg-white text-sidebar hover:bg-white/90 dark:border dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/15',
              )
            }
          >
            <UserPlusIcon className="size-5 shrink-0" />
            <span className={cn('truncate', !open && 'md:hidden')}>Nuevo paciente</span>
          </NavLink>

          {/* Línea divisoria entre las acciones rápidas y la navegación principal */}
          <div aria-hidden="true" className="mx-2 mt-1.5 border-t border-white/15" />
        </div>
      )}

      {/* Navegación principal */}
      <nav
        className={cn(
          'flex flex-1 flex-col gap-1 overflow-y-auto px-3 pt-3 pb-4',
          !open && 'md:px-2',
        )}
      >
        {admin ? (
          NAV_ADMINISTRADOR.map((item) => (
            <SidebarLink key={item.to} item={item} open={open} onNavigate={onNavigate} />
          ))
        ) : (
          <>
            {NAV_PRINCIPAL.map((item) => (
              <SidebarLink key={item.to} item={item} open={open} onNavigate={onNavigate} />
            ))}

            {/* mt-auto empuja los catálogos al fondo de la barra */}
            <div role="group" aria-label="Catálogos" className="mt-auto flex flex-col gap-0.5 pt-6">
              {/* Línea divisoria entre las vistas principales y los catálogos */}
              <div aria-hidden="true" className="mx-2 mb-1.5 border-t border-white/15" />
              {NAV_CATALOGOS.map((item) => (
                <SidebarLink key={item.to} item={item} open={open} onNavigate={onNavigate} secundario />
              ))}
            </div>
          </>
        )}
      </nav>

      {/* Selector de tema */}
      <div className={cn('shrink-0 border-t border-white/15 px-3 py-2', !open && 'md:px-2')}>
        <ThemeToggle variant="sidebar" open={open} />
      </div>

      {/* Pie del Sidebar */}
      <div
        className={cn(
          'flex h-[68px] shrink-0 items-center justify-between gap-2 border-t border-white/15 bg-black/15 px-3',
          !open && 'md:h-auto md:flex-col md:justify-center md:gap-1.5 md:px-2 md:py-2.5',
        )}
      >
        <NavLink
          to="/mi-cuenta"
          onClick={onNavigate}
          title="Mi cuenta"
          aria-label="Mi cuenta"
          className={({ isActive }) =>
            cn(
              'group min-w-0 flex-1 rounded-lg px-2 py-1.5 transition-colors focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none',
              !open && 'md:grid md:size-9 md:flex-none md:place-items-center md:p-0',
              isActive
                ? 'bg-brand text-brand-foreground shadow-xs'
                : 'text-sidebar-foreground/85 hover:bg-white/10 hover:text-white',
            )
          }
        >
          <UserIcon className={cn('hidden size-4 shrink-0', !open && 'md:block')} aria-hidden="true" />
          <div className={cn('min-w-0', !open && 'md:hidden')}>
            <p className="truncate text-sm font-semibold text-white">
              {usuario ? `${usuario.nombre} ${usuario.apellido}` : 'Personal de Guardia'}
            </p>
            <p className="truncate text-sm text-sidebar-foreground/75 group-aria-[current=page]:text-brand-foreground/90">
              {usuario?.email ?? 'Servicio Cardiología'}
            </p>
          </div>
        </NavLink>
        <button
          type="button"
          title="Cerrar sesión"
          aria-label="Cerrar sesión"
          onClick={() => setConfirmarSalidaAbierto(true)}
          className="grid size-9 shrink-0 place-items-center rounded-md border border-white/15 text-sidebar-foreground/85 transition-colors hover:border-transparent hover:bg-brand hover:text-brand-foreground"
        >
          <LogOutIcon className="size-4" />
        </button>
      </div>
    </aside>

    <AlertDialog
      open={confirmarSalidaAbierto}
      onOpenChange={(abierto) => !cerrandoSesion && setConfirmarSalidaAbierto(abierto)}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-lg font-extrabold text-primary">
            ¿Cerrar sesión?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Se cerrará tu sesión actual{usuario?.email ? ` (${usuario.email})` : ''} y vas a tener
            que volver a iniciar sesión para acceder al sistema.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel size="lg" className="h-10 px-4" disabled={bloqueoSalida}>
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            size="lg"
            className="h-10 px-4"
            disabled={bloqueoSalida}
            onClick={(e) => {
              // Radix cierra el diálogo al hacer clic: se cierra recién cuando responde la API
              e.preventDefault()
              void confirmarSalida()
            }}
          >
            {cerrandoSesion ? 'Cerrando sesión…' : 'Cerrar sesión'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  )
}

interface SidebarLinkProps {
  item: NavItem
  open: boolean
  onNavigate?: () => void
  /** Más chico (catálogos). Mismo color que los principales. */
  secundario?: boolean
}

function SidebarLink({
  item: { to, label, icon: Icon, end, exclude },
  open,
  onNavigate,
  secundario = false,
}: SidebarLinkProps) {
  const { pathname } = useLocation()

  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      title={!open ? label : undefined}
      aria-label={label}
      className={({ isActive }) => {
        const activo = isActive && !exclude?.includes(pathname)
        return cn(
          'flex items-center gap-3 rounded-lg px-3.5 transition-colors',
          secundario ? 'h-9 text-[13px] font-normal' : 'h-10 text-sm font-medium',
          !open && 'md:justify-center md:gap-0 md:px-0',
          activo
            ? 'bg-brand font-semibold text-brand-foreground shadow-xs'
            : 'text-sidebar-foreground/90 hover:bg-white/10 hover:text-white',
        )
      }}
    >
      <Icon className={cn('shrink-0', secundario ? 'size-4' : 'size-5')} />
      <span className={cn('truncate', !open && 'md:hidden')}>{label}</span>
    </NavLink>
  )
}
