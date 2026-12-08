import type { ReactNode } from 'react'
import { KeyRoundIcon, Trash2Icon } from 'lucide-react'
import { Paginacion } from '@/components/layout'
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
    <Card className="@container gap-0 overflow-hidden py-0">
      <div
        tabIndex={0}
        role="region"
        aria-label="Listado de usuarios"
        className="overflow-x-auto outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <table className="w-full min-w-[640px] table-fixed border-collapse text-left text-sm">
          <thead>
            <tr className="border-b bg-muted/70 text-sm font-semibold tracking-wide text-primary uppercase">
              <th className="w-[190px] truncate py-3 pr-2.5 pl-3 whitespace-nowrap @[760px]:w-[230px] @[960px]:w-[260px]">
                Apellido y Nombre
              </th>
              <th className="truncate px-2.5 py-3 whitespace-nowrap">Correo</th>
              <th className="w-[124px] px-2.5 py-3 whitespace-nowrap">Rol</th>
              <th className="hidden w-[108px] px-2 py-3 whitespace-nowrap @[760px]:table-cell">
                F. de carga
              </th>
              <th className="w-[210px] py-3 pr-3 pl-2 text-right whitespace-nowrap">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {usuarios.map((u) => {
              const esUnoMismo = u.id === usuarioActualId
              return (
                <tr key={u.id} className="transition-colors hover:bg-muted/35">
                  <td className="py-3 pr-2.5 pl-3">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span
                        className="truncate font-semibold text-foreground"
                        title={`${u.apellido}, ${u.nombre}`}
                      >
                        {u.apellido}, {u.nombre}
                      </span>
                      {esUnoMismo && (
                        <Badge variant="secondary" className="shrink-0">
                          Vos
                        </Badge>
                      )}
                    </div>
                  </td>
                  <td
                    className="truncate px-2.5 py-3 text-muted-foreground"
                    title={u.email}
                  >
                    {u.email}
                  </td>
                  <td className="px-2.5 py-3 whitespace-nowrap">
                    <div className="flex flex-wrap gap-1">
                      {u.roles.map((rol) => (
                        <Badge
                          key={rol}
                          variant="secondary"
                          className={cn(
                            'text-sm font-semibold',
                            rol === ROL_ADMINISTRADOR
                              ? 'bg-brand/10 text-brand'
                              : 'bg-primary/10 text-primary',
                          )}
                        >
                          {rol}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td className="hidden px-2 py-3 whitespace-nowrap text-muted-foreground tabular-nums @[760px]:table-cell">
                    {formatearFecha(u.fechaCarga)}
                  </td>
                  <td className="py-3 pr-3 pl-2 text-right whitespace-nowrap">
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
      <Paginacion
        page={page}
        totalPages={totalPages}
        totalCount={totalCount}
        etiquetaSingular="usuario"
        etiquetaPlural="usuarios"
        onPageChange={onPageChange}
        variante="tabla"
      />
    </Card>
  )
}

/** Filas de relleno mientras se cargan los usuarios por primera vez. */
export function UsuariosTablaSkeleton({ filas = 6 }: { filas?: number }) {
  return (
    <Card className="gap-0 overflow-hidden py-0" aria-hidden="true">
      <div className="divide-y">
        {Array.from({ length: filas }, (_, i) => (
          <div key={i} className="flex items-center gap-4 px-3 py-3.5">
            <div
              className="h-4 flex-1 animate-pulse rounded bg-muted"
              style={{ maxWidth: `${25 + ((i * 17) % 20)}%` }}
            />
            <div
              className="h-4 flex-1 animate-pulse rounded bg-muted/70"
              style={{ maxWidth: `${30 + ((i * 13) % 20)}%` }}
            />
            <div className="h-5 w-20 animate-pulse rounded-full bg-muted" />
            <div className="h-4 w-20 animate-pulse rounded bg-muted" />
            <div className="ml-auto h-7 w-36 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
    </Card>
  )
}
