import { useEffect } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import logoImg from '@/assets/logo-icono.webp'
import { ThemeToggle } from '@/components/layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  inicioSegunRol,
  limpiarSalidaExplicita,
  puedeAccederARuta,
  useSesion,
  type UsuarioActual,
} from '@/lib/sesion'
import { iniciarSesion, type Credenciales } from '../api/authApi'
import { LoginForm } from '../components/LoginForm'

/** Página a la que vuelve el usuario después de loguearse: la que quiso abrir (si su rol tiene acceso), o su inicio según rol. */
function destinoTrasLogin(state: unknown, usuario: UsuarioActual | undefined | null): string {
  const desde = (state as { desde?: string } | null)?.desde
  if (desde && desde.startsWith('/') && desde !== '/login' && puedeAccederARuta(usuario, desde)) {
    return desde
  }
  return inicioSegunRol(usuario)
}

/** RF-03 — Inicio de sesión del personal del Servicio. */
export function LoginPage() {
  const sesion = useSesion()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    limpiarSalidaExplicita()
  }, [])

  // Con sesión activa no tiene sentido mostrar el login
  if (sesion) return <Navigate to={destinoTrasLogin(location.state, sesion.usuario)} replace />

  const ingresar = async (credenciales: Credenciales) => {
    const nuevaSesion = await iniciarSesion(credenciales)
    navigate(destinoTrasLogin(location.state, nuevaSesion.usuario), { replace: true })
  }

  return (
    <main className="relative grid min-h-dvh place-items-center bg-background px-4 py-14 sm:py-4">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-3">
          <img
            src={logoImg}
            alt=""
            className="size-14 rounded-2xl bg-white object-cover shadow-sm ring-1 ring-black/5 dark:ring-white/10"
          />
          <div className="leading-tight">
            <p className="text-xl font-extrabold tracking-tight text-primary">Cardiología</p>
            <p className="text-sm text-muted-foreground">Hospital General San Martín</p>
          </div>
        </div>

        <Card className="gap-5 border-t-4 border-t-brand py-6">
          <CardHeader className="px-6">
            <CardTitle className="text-2xl font-extrabold tracking-tight text-primary">
              <h1>Iniciar sesión</h1>
            </CardTitle>
            <CardDescription>Ingresá con tu correo electrónico y contraseña.</CardDescription>
          </CardHeader>
          <CardContent className="px-6">
            <LoginForm onSubmit={ingresar} />
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
