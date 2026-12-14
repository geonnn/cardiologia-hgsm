import type { ComponentType } from 'react'
import { createBrowserRouter, redirect } from 'react-router'
import { RequireAuth } from '@/features/auth/components/RequireAuth'
import { RequireRol } from '@/features/auth/components/RequireRol'
import { esAdministrador, inicioSegunRol, obtenerSesion } from '@/lib/sesion'

import { HydrateFallback, RootLayout } from './RootLayout'

/** Carga diferida de un componente nombrado para que cada ruta genere su propio chunk. */
function lazyComponent<K extends string>(
  importer: () => Promise<Record<K, ComponentType>>,
  exportName: K,
) {
  return async () => {
    const mod = await importer()
    return { Component: mod[exportName] }
  }
}

/**
 * Redirige antes de renderizar cuando el rol de la sesión vigente no tiene acceso al grupo de rutas,
 * evitando mostrar `<main>` en blanco durante la transición.
 */
function requerirRolLoader(permitido: 'administrador' | 'personal') {
  return () => {
    const sesion = obtenerSesion()
    if (!sesion) return null // RequireAuth redirige a /login preservando state.desde
    const admin = esAdministrador(sesion.usuario)
    const tieneAcceso = permitido === 'administrador' ? admin : !admin
    return tieneAcceso ? null : redirect(inicioSegunRol(sesion.usuario))
  }
}

/**
 * Rutas de la aplicación con code-splitting por ruta (`lazy`).
 * En producción, nginx devuelve index.html para cualquier ruta (try_files),
 * así que recargar el navegador en /camas funciona.
 */
export const router = createBrowserRouter([
  {
    path: '/',
    Component: RootLayout,
    HydrateFallback,
    children: [
      // RF-03: única ruta pública
      {
        path: 'login',
        lazy: lazyComponent(() => import('@/features/auth/pages/LoginPage'), 'LoginPage'),
      },
      {
        // El resto de la app exige sesión: sin ella, RequireAuth redirige a /login
        Component: RequireAuth,
        children: [
          {
            lazy: lazyComponent(() => import('@/components/layout/AppShell'), 'AppShell'),
            children: [
              {
                // RF-05 y RF-06: perfil propio accesible para cualquier usuario autenticado
                path: 'mi-cuenta',
                lazy: lazyComponent(
                  () => import('@/features/auth/pages/MiCuentaPage'),
                  'MiCuentaPage',
                ),
              },
              {
                // Sólo el administrador: gestión de usuarios (RF-02, RF-07 a RF-09)
                loader: requerirRolLoader('administrador'),
                element: <RequireRol permitido="administrador" />,
                children: [
                  {
                    path: 'usuarios',
                    lazy: lazyComponent(
                      () => import('@/features/usuarios/pages/UsuariosPage'),
                      'UsuariosPage',
                    ),
                  },
                ],
              },
              {
                // El resto del personal; el administrador no tiene acceso y es redirigido a /usuarios
                loader: requerirRolLoader('personal'),
                element: <RequireRol permitido="personal" />,
                children: [
                  {
                    index: true,
                    lazy: lazyComponent(
                      () => import('@/features/inicio/pages/InicioPage'),
                      'InicioPage',
                    ),
                  },
                  {
                    path: 'camas',
                    lazy: lazyComponent(
                      () => import('@/features/camas/pages/CamasPage'),
                      'CamasPage',
                    ),
                  },
                  {
                    path: 'obras-sociales',
                    lazy: lazyComponent(
                      () => import('@/features/catalogos/pages/ObrasSocialesPage'),
                      'ObrasSocialesPage',
                    ),
                  },
                  {
                    path: 'tipos-estudio',
                    lazy: lazyComponent(
                      () => import('@/features/catalogos/pages/TiposEstudioPage'),
                      'TiposEstudioPage',
                    ),
                  },
                  {
                    path: 'motivos-internacion',
                    lazy: lazyComponent(
                      () => import('@/features/catalogos/pages/MotivosInternacionPage'),
                      'MotivosInternacionPage',
                    ),
                  },
                  {
                    path: 'factores-de-riesgo',
                    lazy: lazyComponent(
                      () => import('@/features/catalogos/pages/FactoresDeRiesgoPage'),
                      'FactoresDeRiesgoPage',
                    ),
                  },
                  {
                    path: 'pacientes',
                    children: [
                      {
                        index: true,
                        lazy: lazyComponent(
                          () => import('@/features/pacientes/pages/PacientesPage'),
                          'PacientesPage',
                        ),
                      },
                      {
                        path: 'nuevo',
                        lazy: lazyComponent(
                          () => import('@/features/pacientes/pages/NuevoPacientePage'),
                          'NuevoPacientePage',
                        ),
                      },
                      {
                        path: ':id',
                        lazy: lazyComponent(
                          () => import('@/features/pacientes/pages/DetallePacientePage'),
                          'DetallePacientePage',
                        ),
                      },
                    ],
                  },
                  {
                    path: 'internaciones',
                    children: [
                      {
                        path: 'nueva',
                        lazy: lazyComponent(
                          () => import('@/features/internaciones/pages/NuevaInternacionPage'),
                          'NuevaInternacionPage',
                        ),
                      },
                      {
                        path: ':id',
                        lazy: lazyComponent(
                          () => import('@/features/internaciones/pages/DetalleInternacionPage'),
                          'DetalleInternacionPage',
                        ),
                      },
                    ],
                  },
                ],
              },
              {
                path: '*',
                lazy: lazyComponent(() => import('./NotFoundPage'), 'NotFoundPage'),
              },
            ],
          },
        ],
      },
    ],
  },
], { basename: import.meta.env.BASE_URL })
