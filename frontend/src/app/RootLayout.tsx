import { Outlet } from 'react-router'
import { Toaster } from '@/components/ui/sonner'

/** Layout común a todas las rutas: renderiza la página actual y los avisos (toasts). */
export function RootLayout() {
  return (
    <>
      <Outlet />
      <Toaster position="bottom-center" offset={92} />
    </>
  )
}

/** Pantalla de transición mientras se descarga el chunk inicial de la ruta. */
export function HydrateFallback() {
  return (
    <div
      className="grid min-h-dvh place-items-center bg-background"
      aria-busy="true"
      aria-label="Cargando aplicación"
    >
      <div className="size-8 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
    </div>
  )
}
