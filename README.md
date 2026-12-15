# Sistema de Gestión — Servicio de Cardiología (Hospital General San Martín)

Aplicación web para la gestión asistencial y el seguimiento clínico de pacientes internados en el Servicio de Cardiología del Hospital General San Martín. Permite estructurar y centralizar la operación diaria del servicio —mapa de camas de Unidad Coronaria (UCO) y Sala, padrón e historia clínica de pacientes, internaciones, evoluciones, tratamientos, estudios complementarios y pendientes de guardia— en una plataforma web autónoma y sin dependencias externas de red en tiempo de ejecución.

---

## Funcionalidades principales

- **Tablero de inicio (`/`)**: vista resumida del estado del servicio con ocupación general, camas disponibles, camas en aislamiento, ingresos del día, desglose por sector (UCO y Sala), internaciones de mayor estadía, altas recientes y pendientes activos sin resolver.
- **Mapa de camas (`/camas`)**: gestión por sector (**UCO** y **Sala**) con estados de cama (*Disponible*, *Ocupada*, *En aislamiento* y *Deshabilitada*), alertas visuales cuando el tipo de manejo clínico difiere del sector físico de la cama, alta/baja/habilitación de camas y bloqueo por aislamiento vinculado obligatoriamente a una internación activa del mismo sector.
- **Padrón e historia clínica de pacientes (`/pacientes`)**: registro y edición de datos filiatorios, contactos de emergencia, factores de riesgo cardiovasculares, antecedentes, médico de cabecera, historial de internaciones y estudios complementarios, con búsqueda y filtros avanzados paginados.
- **Gestión de internaciones (`/internaciones`)**:
  - Alta de internación con selección de paciente, cama, tipo de manejo (UCO/Sala), motivos de internación, obra social, enfermedad actual, aislamiento (con bloqueo opcional de cama contigua), antropometría, tratamiento previo e indicación inicial.
  - Modificación de internación activa con soporte de pase a cama disponible e intercambio automático (*swap*) entre dos camas ocupadas.
  - Seguimiento cronológico en pestañas: **Resumen clínico**, **Evolución** (alta con copia de la última nota, edición de la última evolución y eliminación), **Tratamientos** (alta con copia del último esquema, edición del último y eliminación) y **Pendientes** (alta, filtrado y marcado/desmarcado de resolución).
  - Registro de fin de internación (*Alta hospitalaria*, *Traslado*, *Retiro voluntario* u *Óbito*), liberando automáticamente la cama ocupada y cualquier cama bloqueada por aislamiento.
- **Catálogos de referencia**: administración de obras sociales, tipos de estudio, motivos de internación y factores de riesgo cardiovasculares.
- **Usuarios y control de acceso (`/usuarios`, `/mi-cuenta`)**: separación estricta en dos roles:
  - **Usuario**: acceso a todas las funciones asistenciales y catálogos del servicio.
  - **Administrador**: gestión exclusiva de cuentas de usuario (alta, edición, cambio de rol y baja).
- **Interfaz pensada para guardia**: diseño responsive, tema **Sistema** (detección automática del sistema operativo), **Claro** y **Oscuro** persistente, y operación offline con tipografía empaquetada localmente.

---

## Tecnologías utilizadas

### Backend

| Componente | Tecnología |
| --- | --- |
| Plataforma y lenguaje | .NET 10 (`net10.0`) · C# |
| Framework web | ASP.NET Core 10 Web API |
| Acceso a datos | Entity Framework Core 10 · Npgsql (`Npgsql.EntityFrameworkCore.PostgreSQL`) |
| Autenticación e identidad | ASP.NET Core Identity · JWT Bearer (`Microsoft.IdentityModel.JsonWebTokens`) |
| Manejo funcional de errores | `ErrorOr` · ProblemDetails (RFC 7807) |
| Documentación de API (dev) | `Microsoft.AspNetCore.OpenApi` · Scalar (`Scalar.AspNetCore`) |

### Frontend

| Componente | Tecnología |
| --- | --- |
| Librería y lenguaje | React 19 · TypeScript · React Compiler (`babel-plugin-react-compiler`) |
| Empaquetador y linter | Vite 8 · Oxlint |
| Enrutamiento y HTTP | React Router 8 · Axios |
| Estilos y componentes UI | Tailwind CSS 4 · shadcn/ui (Radix UI) · Lucide · Sonner · React Day Picker |
| Tipografía local | `@fontsource/figtree` (pesos 400–800 empaquetados en el bundle) |
| Contrato tipado de API | `openapi-typescript` (esquema generado en `frontend/src/api/schema.d.ts`) |

### Base de datos e infraestructura

| Componente | Tecnología |
| --- | --- |
| Motor de base de datos | PostgreSQL 18 |
| Servidor web de referencia | Nginx (`nginx:1-alpine`, plantilla configurable por `API_UPSTREAM`) |
| Contenerización (opcional) | Docker · Docker Compose v2 (builds multi-stage, API con usuario no-root) |

---

## Arquitectura

### Visión general

```text
Navegador
   |
   | HTTP / HTTPS
   v
+--------------------------------------------------------+
|  Frontend SPA (estáticos `frontend/dist`)              |
|  - Servible por Nginx, Apache, IIS o cualquier proxy   |
|  - Enrutamiento configurable (`VITE_BASE_PATH`)        |
|  - Proxy `/api/*` (mismo origen) o `VITE_API_URL`      |
+--------------------------------------------------------+
   |
   | HTTP interno o dominio separado (con CORS)
   v
+--------------------------------------------------------+
|  Backend Web API (ASP.NET Core 10)                     |
|  - WebApi  -->  Application  -->  Domain               |
|                      ^              ^                  |
|                      +--- Infrastructure               |
+--------------------------------------------------------+
   |
   | Npgsql / EF Core 10 (migraciones mediante `--migrate`)
   v
+--------------------------------------------------------+
|  PostgreSQL 18 (100 % del estado persistido)           |
+--------------------------------------------------------+
```

El repositorio incluye un stack de referencia con Docker Compose (`compose.prod.yml`) donde Nginx sirve la SPA y actúa como proxy inverso hacia la API, pero los tres componentes están desacoplados y pueden desplegarse por separado, con o sin contenedores, en raíz (`/`) o en una subruta, y en el mismo origen o en dominios independientes con CORS.

### Backend (Clean Architecture + CQRS)

La solución `backend/CardiologiaHGSM/CardiologiaHGSM.slnx` está organizada en cuatro capas con dependencias dirigidas hacia el dominio:

- **`CardiologiaHGSM.Domain`**: entidades ricas con invariantes encapsulados (`Cama`, `Paciente`, `Internacion`, `Evolucion`, `Tratamiento`, `Pendiente`, `Estudio`, `Usuario`, catálogos), objetos de valor (`Dni`), máquina de estados de cama y errores tipados con `ErrorOr`. No depende de infraestructura ni frameworks web.
- **`CardiologiaHGSM.Application`**: casos de uso organizados por módulo bajo un patrón CQRS liviano (`ICommandHandler` / `IQueryHandler`) registrado automáticamente en el contenedor de dependencias, sin librerías de mediación externas.
- **`CardiologiaHGSM.Infrastructure`**: `CardiologiaDbContext` (EF Core + PostgreSQL con control de concurrencia optimista mediante `xmin`), repositorios, migraciones, identidad (`IdentitySeeder`, `SesionService`, `ValidadorDeToken`) y generador de datos de prueba (`DemoSeed`, restringido exclusivamente a entorno `Development`).
- **`CardiologiaHGSM.WebApi`**: controladores REST, autenticación JWT con validación en base de datos, política de autorización restrictiva por defecto (`FallbackPolicy` exige sesión en toda la API salvo login y `/api/health`), traducción de excepciones de concurrencia y restricciones únicas a `ProblemDetails` (RFC 7807) y comandos CLI (`--migrate`, `--seed-demo`).

### Seguridad

- **Autorización por defecto**: todos los endpoints requieren autenticación Bearer JWT salvo `POST /api/auth/login` y `GET /api/health`.
- **Revocación real de tokens**: cada petición autenticada verifica contra base de datos (`ValidadorDeToken`) que la sesión no haya sido cerrada ni invalidada por un cambio de contraseña o baja de usuario.
- **Protección contra fuerza bruta**: bloqueo automático tras 5 intentos fallidos de inicio de sesión durante 5 minutos.
- **Aislamiento de producción**: OpenAPI/Scalar y `--seed-demo` están deshabilitados fuera de `Development`, `appsettings.Development.json` se excluye del `publish`, `backend/Dockerfile` corre como usuario no-root (`$APP_UID`) y `compose.prod.yml` mantiene PostgreSQL aislado en la red interna de contenedores.

### Frontend (SPA modular por dominio)

El código de `frontend/src/` se organiza por módulos funcionales independientes (`features/auth`, `features/inicio`, `features/camas`, `features/pacientes`, `features/internaciones`, `features/catalogos`, `features/usuarios`), donde cada módulo encapsula sus páginas, componentes, hooks, cliente API y validaciones. Los tipos de comunicación con el backend se sincronizan directamente desde el esquema OpenAPI de la Web API.

---

## Estructura del repositorio

```text
.
├── backend/
│   ├── Dockerfile                          # Build multi-stage .NET 10 (usuario no-root)
│   └── CardiologiaHGSM/
│       ├── CardiologiaHGSM.slnx
│       └── src/
│           ├── CardiologiaHGSM.Domain/
│           ├── CardiologiaHGSM.Application/
│           ├── CardiologiaHGSM.Infrastructure/
│           └── CardiologiaHGSM.WebApi/
├── frontend/
│   ├── Dockerfile                          # Build Vite + Nginx 1-alpine parametrizable
│   ├── nginx.conf                          # Plantilla Nginx (SPA fallback, proxy /api/, caché y headers)
│   ├── public/                             # Recursos estáticos (favicon)
│   └── src/
│       ├── api/                            # Tipos OpenAPI generados (schema.d.ts)
│       ├── app/                            # Router y layout raíz
│       ├── components/                     # Primitivos UI (shadcn/ui), formularios y layout
│       ├── features/                       # Módulos de negocio
│       ├── hooks/                          # Hooks reutilizables (queries, bloqueo, filtros)
│       └── lib/                            # Cliente Axios, sesión, tema, fechas
├── docs/                                   # SRS, minutas de relevamiento y modelos de datos
├── compose.yml                             # PostgreSQL local para desarrollo
├── compose.prod.yml                        # Stack de referencia para producción con Docker Compose
├── .env.example                            # Plantilla de variables de entorno
├── DEPLOY.md                               # Guía de despliegue (Docker y sin Docker), configuración y respaldos
└── LICENSE                                 # GNU GPL v3.0
```

---

## Desarrollo local

### Requisitos previos

- .NET SDK 10 (`global.json` fija `10.0.100`).
- Node.js 24+ y npm.
- Docker y Docker Compose (para levantar PostgreSQL localmente) o una instancia local de PostgreSQL 18.

### 1. Levantar la base de datos

```bash
docker compose up -d
```

### 2. Aplicar migraciones y cargar datos de prueba (opcional)

Desde `backend/CardiologiaHGSM`:

```bash
# Aplicar migraciones
dotnet run --project src/CardiologiaHGSM.WebApi -- --migrate

# Aplicar migraciones y cargar datos demo (camas, catálogos, pacientes e internaciones ficticias)
dotnet run --project src/CardiologiaHGSM.WebApi -- --migrate --seed-demo
```

El comando `--seed-demo` solo puede ejecutarse cuando `ASPNETCORE_ENVIRONMENT=Development`.

### 3. Ejecutar el backend

```bash
dotnet run --project src/CardiologiaHGSM.WebApi
```

- API disponible en `http://localhost:5000`.
- Documentación interactiva Scalar disponible en `http://localhost:5000/scalar` y esquema OpenAPI en `http://localhost:5000/openapi/v1.json` (solo en `Development`).
- Credenciales del administrador inicial de desarrollo definidas en `src/CardiologiaHGSM.WebApi/appsettings.Development.json`.

### 4. Ejecutar el frontend

```bash
npm --prefix frontend install
npm --prefix frontend run dev
```

- Aplicación disponible en `http://localhost:5173` (Vite redirige automáticamente `/api` hacia `http://localhost:5000`, configurable con `API_PROXY_TARGET`).

### Comandos útiles

```bash
# Compilar la solución backend
dotnet build backend/CardiologiaHGSM/CardiologiaHGSM.slnx

# Linter y compilación de producción del frontend
npm --prefix frontend run lint
npm --prefix frontend run build

# Regenerar tipos TypeScript desde el OpenAPI de la API local
npm --prefix frontend run generate:api
```

---

## Despliegue en producción

Como referencia rápida con Docker Compose (`compose.prod.yml`):

```bash
cp .env.example .env
# Completar credenciales y JWT_KEY en .env
docker compose -f compose.prod.yml up -d --build
```

Para la referencia completa de variables de entorno, despliegue sin Docker (Linux o Windows), configuración de subruta o CORS, y comandos estándar de respaldo/migración de PostgreSQL (`pg_dump` / `pg_restore`), consultar **[DEPLOY.md](./DEPLOY.md)**.

---

## Documentación adicional

- [Guía de despliegue y configuración (`DEPLOY.md`)](./DEPLOY.md)
- [Especificación de Requisitos de Software — SRS](./docs/SRS%20-%20Cardiolog%C3%ADa%20San%20Mart%C3%ADn.md)
- [Modelo conceptual de datos](./docs/cardiolog_a_san_mart_n_conceptual.jpg) y [modelo físico](./docs/cardiolog%C3%ADa_san_mart%C3%ADn_f%C3%ADsico.txt)

---

## Licencia

Este proyecto se distribuye bajo la licencia **GNU General Public License v3.0 (GPL-3.0)**. Ver el archivo [LICENSE](./LICENSE) para más detalles.
