import type { ComponentType } from 'react'
import { createBrowserRouter } from 'react-router'
import { RequireAuth } from '@/features/auth/components/RequireAuth'
import { RequireRol } from '@/features/auth/components/RequireRol'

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
                // Sólo el administrador: gestión de usuarios (RF-02, RF-07 a RF-09)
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
    ],
  },
])
