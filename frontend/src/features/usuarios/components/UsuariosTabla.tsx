import type { ReactNode } from 'react'
import { ChevronLeftIcon, ChevronRightIcon, KeyRoundIcon, Trash2Icon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatearFecha } from '@/lib/fechas'
import { ROL_ADMINISTRADOR } from '@/lib/sesion'
import { cn } from '@/lib/utils'
import type { Usuario } from '../api/usuariosApi'

interface UsuariosTablaProps {
  usuarios: ReadonlyArray<Usuario>
  /** Id del administrador logueado: su fila no muestra acciones (no puede eliminarse a sí mismo). */
  usuarioActualId?: string
  page: number
  totalPages: number
  totalCount: number
  onPageChange: (page: number) => void
  onCambiarPassword: (usuario: Usuario) => void
  onEliminar: (usuario: Usuario) => void
  empty?: ReactNode
}

/** Tabla paginada de usuarios (RF-08): nombre, apellido, correo, rol y fecha de carga. */
export function UsuariosTabla({
  usuarios,
  usuarioActualId,
  page,
  totalPages,
  totalCount,
  onPageChange,
  onCambiarPassword,
  onEliminar,
  empty,
}: UsuariosTablaProps) {
  if (usuarios.length === 0) return <>{empty}</>

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b bg-muted/70 text-sm font-semibold tracking-wide text-primary uppercase">
              <th className="px-4 py-3 whitespace-nowrap">Apellido</th>
              <th className="px-4 py-3 whitespace-nowrap">Nombre</th>
              <th className="px-4 py-3 whitespace-nowrap">Correo electrónico</th>
              <th className="px-4 py-3 whitespace-nowrap">Rol</th>
              <th className="px-4 py-3 whitespace-nowrap">F. de carga</th>
              <th className="px-4 py-3 text-right whitespace-nowrap">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {usuarios.map((u) => {
              const esUnoMismo = u.id === usuarioActualId
              return (
                <tr key={u.id} className="transition-colors hover:bg-muted/35">
                  <td className="px-4 py-3 font-semibold text-foreground">{u.apellido}</td>
                  <td className="px-4 py-3 text-foreground">
                    {u.nombre}
                    {esUnoMismo && (
                      <Badge variant="secondary" className="ml-2 align-middle text-[11px]">
                        Vos
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 break-all text-muted-foreground">{u.email}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex flex-wrap gap-1">
                      {u.roles.map((rol) => (
                        <Badge
                          key={rol}
                          variant="secondary"
                          className={cn(
                            'font-semibold',
                            rol === ROL_ADMINISTRADOR ? 'bg-brand/10 text-brand' : 'bg-primary/10 text-primary',
                          )}
                        >
                          {rol}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap tabular-nums text-muted-foreground">
                    {formatearFecha(u.fechaCarga)}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {esUnoMismo ? (
                      <span className="text-sm text-muted-foreground">Tu cuenta</span>
                    ) : (
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onCambiarPassword(u)}
                          aria-label={`Cambiar la contraseña de ${u.nombre} ${u.apellido}`}
                        >
                          <KeyRoundIcon className="size-3.5" />
                          <span>Contraseña</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => onEliminar(u)}
                          aria-label={`Eliminar a ${u.nombre} ${u.apellido}`}
                        >
                          <Trash2Icon className="size-3.5" />
                          <span>Eliminar</span>
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Pie de paginación */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
        <span>
          Total: <strong className="text-foreground">{totalCount}</strong> {totalCount === 1 ? 'usuario' : 'usuarios'}{' '}
          (Página {page} de {totalPages})
        </span>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            <ChevronLeftIcon className="size-4" />
            <span>Anterior</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            <span>Siguiente</span>
            <ChevronRightIcon className="size-4" />
          </Button>
        </div>
      </div>
    </Card>
  )
}

/** Filas de relleno mientras se cargan los usuarios por primera vez. */
export function UsuariosTablaSkeleton({ filas = 6 }: { filas?: number }) {
  return (
    <Card className="gap-0 overflow-hidden py-0" aria-hidden="true">
      <div className="divide-y">
        {Array.from({ length: filas }, (_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-3.5">
            <div className="h-4 w-24 animate-pulse rounded bg-muted" />
            <div className="h-4 w-20 animate-pulse rounded bg-muted" />
            <div
              className="h-4 flex-1 animate-pulse rounded bg-muted"
              style={{ maxWidth: `${30 + ((i * 19) % 30)}%` }}
            />
            <div className="h-5 w-20 animate-pulse rounded-full bg-muted" />
            <div className="ml-auto h-7 w-36 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
    </Card>
  )
}
