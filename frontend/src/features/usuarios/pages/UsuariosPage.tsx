import { useState } from 'react'
import { FilterIcon, PlusIcon, UserSearchIcon } from 'lucide-react'
import { toast } from 'sonner'
import { PageTitle } from '@/components/layout'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { mensajeDeError } from '@/lib/api'
import { useSesion } from '@/lib/sesion'
import { cn } from '@/lib/utils'
import type { Usuario } from '../api/usuariosApi'
import { CambiarPasswordDialog } from '../components/CambiarPasswordDialog'
import { EliminarUsuarioDialog } from '../components/EliminarUsuarioDialog'
import { NuevoUsuarioDialog } from '../components/NuevoUsuarioDialog'
import { UsuariosFiltros } from '../components/UsuariosFiltros'
import { UsuariosTabla, UsuariosTablaSkeleton } from '../components/UsuariosTabla'
import { useUsuarios } from '../hooks/useUsuarios'
import type { DatosNuevoUsuario } from '../validaciones'

/** Panel del administrador: alta (RF-02), cambio de contraseña (RF-07), listado (RF-08) y baja (RF-09) de usuarios. */
export function UsuariosPage() {
  const usuarioActualId = useSesion()?.usuario.id
  const [filtrosMobileAbiertos, setFiltrosMobileAbiertos] = useState(false)
  const u = useUsuarios()

  // El `open` va aparte del usuario para que el texto de los modales no cambie mientras se cierran
  const [creando, setCreando] = useState(false)
  const [passwordAbierto, setPasswordAbierto] = useState(false)
  const [aCambiarPassword, setACambiarPassword] = useState<Usuario>()
  const [eliminarAbierto, setEliminarAbierto] = useState(false)
  const [aEliminar, setAEliminar] = useState<Usuario>()

  // Si la API rechaza, el error vuelve al formulario y el modal queda abierto
  const crear = async (datos: DatosNuevoUsuario) => {
    await u.crear(datos)
    setCreando(false)
    toast.success(`Usuario ${datos.nombre.trim()} ${datos.apellido.trim()} creado`)
  }

  const cambiarPassword = async (usuario: Usuario, nueva: string, confirmacion: string) => {
    await u.cambiarPassword(usuario.id, nueva, confirmacion)
    setPasswordAbierto(false)
    toast.success(`Contraseña de ${usuario.nombre} ${usuario.apellido} actualizada. Ya puede ingresar con la nueva.`)
  }

  const eliminar = async (usuario: Usuario) => {
    try {
      await u.eliminar(usuario.id)
      toast.success(`Usuario ${usuario.nombre} ${usuario.apellido} eliminado`)
    } catch (e) {
      // Ej. 409: no puede eliminarse a sí mismo o es el último administrador
      toast.error(mensajeDeError(e))
    }
  }

  const contenidoTabla = () => {
    if (u.error && u.usuarios.length === 0) {
      return (
        <Empty className="border-2 border-dashed bg-card">
          <EmptyHeader>
            <EmptyTitle className="font-extrabold">No se pudieron cargar los usuarios</EmptyTitle>
            <EmptyDescription>{u.error}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button type="button" variant="outline" size="lg" className="h-10 px-4" onClick={u.recargar}>
              Reintentar
            </Button>
          </EmptyContent>
        </Empty>
      )
    }

    if (u.cargandoInicial) return <UsuariosTablaSkeleton />

    return (
      <UsuariosTabla
        usuarios={u.usuarios}
        usuarioActualId={usuarioActualId}
        page={u.page}
        totalPages={u.totalPages}
        totalCount={u.totalCount}
        onPageChange={u.setPage}
        onCambiarPassword={(usuario) => {
          setACambiarPassword(usuario)
          setPasswordAbierto(true)
        }}
        onEliminar={(usuario) => {
          setAEliminar(usuario)
          setEliminarAbierto(true)
        }}
        empty={
          // Siempre existe al menos el administrador logueado: si no hay filas es por la búsqueda o los filtros
          <Empty className="border-2 border-dashed bg-card py-12">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <UserSearchIcon />
              </EmptyMedia>
              <EmptyTitle className="font-extrabold">No se encontraron usuarios</EmptyTitle>
              <EmptyDescription>Ningún usuario coincide con la búsqueda o los filtros aplicados.</EmptyDescription>
            </EmptyHeader>
            {u.tieneFiltrosActivos && (
              <EmptyContent>
                <Button type="button" variant="outline" size="lg" className="h-10 px-4" onClick={u.limpiarFiltros}>
                  Limpiar filtros
                </Button>
              </EmptyContent>
            )}
          </Empty>
        }
      />
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>Administración de usuarios</PageTitle>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-10 px-3 @[960px]/main:hidden"
            onClick={() => setFiltrosMobileAbiertos((prev) => !prev)}
            aria-expanded={filtrosMobileAbiertos}
          >
            <FilterIcon className="size-4" />
            <span>Filtros</span>
            {u.tieneFiltrosActivos && <span className="size-2 rounded-full bg-brand" aria-hidden="true" />}
          </Button>

          <Button
            type="button"
            variant="brand"
            size="lg"
            className="h-10 px-4 font-semibold"
            onClick={() => setCreando(true)}
          >
            <PlusIcon className="size-4" strokeWidth={2.5} />
            <span>Nuevo usuario</span>
          </Button>
        </div>
      </div>

      {u.error && u.usuarios.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <span>{u.error}</span>
          <Button type="button" variant="outline" size="sm" onClick={u.recargar}>
            Reintentar
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-5 @[960px]/main:grid-cols-[290px_minmax(0,1fr)]">
        <aside className={cn(filtrosMobileAbiertos ? 'block' : 'hidden', '@[960px]/main:block')}>
          <UsuariosFiltros
            nombre={u.nombre}
            onNombreChange={u.setNombre}
            apellido={u.apellido}
            onApellidoChange={u.setApellido}
            email={u.email}
            onEmailChange={u.setEmail}
            orden={u.orden}
            onOrdenChange={u.setOrden}
            fechaDesde={u.fechaDesde}
            onFechaDesdeChange={u.setFechaDesde}
            fechaHasta={u.fechaHasta}
            onFechaHastaChange={u.setFechaHasta}
            tieneFiltrosActivos={u.tieneFiltrosActivos}
            onLimpiar={u.limpiarFiltros}
          />
        </aside>

        <section aria-busy={u.actualizando} className={cn('min-w-0 transition-opacity', u.actualizando && 'opacity-60')}>
          {contenidoTabla()}
        </section>
      </div>

      <NuevoUsuarioDialog open={creando} onOpenChange={setCreando} roles={u.roles} onCrear={crear} />

      <CambiarPasswordDialog
        open={passwordAbierto}
        onOpenChange={setPasswordAbierto}
        usuario={aCambiarPassword}
        onConfirmar={cambiarPassword}
      />

      <EliminarUsuarioDialog
        open={eliminarAbierto}
        usuario={aEliminar}
        onOpenChange={setEliminarAbierto}
        onConfirmar={eliminar}
      />
    </div>
  )
}
