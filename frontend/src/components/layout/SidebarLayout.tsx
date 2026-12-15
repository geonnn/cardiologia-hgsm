import type { ReactNode } from 'react'

interface SidebarLayoutProps {
  /** Contenido de la barra lateral (visible desde `@[860px]/main`, fijo al costado al hacer scroll). */
  sidebar: ReactNode
  sidebarLabel?: string
  children: ReactNode
}

/** Layout de dos columnas internas (filtros fijos a la izquierda en desktop, una columna en pantallas menores). */
export function SidebarLayout({ sidebar, sidebarLabel, children }: SidebarLayoutProps) {
  return (
    <div className="mx-auto grid w-full max-w-[1400px] grid-cols-1 gap-6 @[860px]/main:grid-cols-[250px_minmax(0,1fr)]">
      <aside aria-label={sidebarLabel} className="hidden border-r pr-6 @[860px]/main:block">
        <div className="sticky top-0 -mx-1 max-h-[calc(100dvh-2rem)] space-y-5 overflow-y-auto overscroll-contain px-1 pb-1 md:max-h-[calc(100dvh-3.5rem)]">
          {sidebar}
        </div>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

interface SidebarSectionProps {
  title?: string
  children: ReactNode
}

/** Bloque con título dentro de la sidebar. */
export function SidebarSection({ title, children }: SidebarSectionProps) {
  return (
    <section>
      {title && <h2 className="mb-3 text-[15px] font-semibold text-muted-foreground">{title}</h2>}
      {children}
    </section>
  )
}
