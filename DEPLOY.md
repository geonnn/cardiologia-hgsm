# Guía de despliegue — Cardiología HGSM

Esta guía documenta los componentes del sistema, las variables de configuración soportadas y las distintas formas de desplegar la aplicación en producción (con Docker Compose, contenedores independientes o instalación directa sin contenedores en Linux o Windows).

---

## 1. Componentes del sistema

El sistema se compone de tres piezas desacopladas:

1. **Frontend (SPA estática)**: bundle generado con Vite (`frontend/dist`) que incluye la tipografía local (`@fontsource/figtree`) y no requiere acceso a internet en tiempo de ejecución.
2. **Backend (Web API .NET 10)**: servicio HTTP ASP.NET Core (`CardiologiaHGSM.WebApi`) que expone la API bajo `/api/*` y el healthcheck en `GET /api/health`.
3. **Base de datos (PostgreSQL)**: almacena el estado del sistema (usuarios, roles, camas, catálogos, pacientes, internaciones, evoluciones, tratamientos, estudios y pendientes). No requiere almacenamiento de archivos en disco.

---

## 2. Variables de configuración

### Backend (ASP.NET Core)

Todas las opciones de `appsettings.json` pueden sobrescribirse mediante variables de entorno estándar de .NET (usando `__` como separador de secciones):

| Variable | Obligatoria | Valor por defecto | Descripción |
| --- | --- | --- | --- |
| `ASPNETCORE_ENVIRONMENT` | Sí | `Production` | En producción debe ser `Production` (deshabilita OpenAPI/Scalar y bloquea `--seed-demo`). |
| `ConnectionStrings__DefaultConnection` | Sí | — | Cadena de conexión Npgsql a PostgreSQL (`Host=...;Port=5432;Database=...;Username=...;Password=...`). |
| `Jwt__Key` | Sí | — | Clave secreta para firmar los JWT (mínimo 32 bytes; ej. `openssl rand -base64 48`). Cambiarla invalida las sesiones activas. |
| `Jwt__Issuer` | No | `cardiologia-hgsm` | Emisor del token JWT. |
| `Jwt__Audience` | No | `cardiologia-hgsm` | Audiencia del token JWT. |
| `Jwt__ExpiracionHoras` | No | `12` | Vigencia de los tokens de sesión en horas. |
| `Seed__Admin__Email` | Primer arranque | — | Correo del administrador inicial (solo se usa si no existe ningún usuario con rol `Administrador`). |
| `Seed__Admin__Password` | Primer arranque | — | Contraseña del administrador inicial (**entre 6 y 12 caracteres, al menos una minúscula y un número**). |
| `Seed__Admin__Nombre` | No | `Administrador` | Nombre del administrador inicial. |
| `Seed__Admin__Apellido` | No | `Sistema` | Apellido del administrador inicial. |
| `Cors__OrigenesPermitidos__0` | Solo si difiere el origen | `[]` | Orígenes CORS permitidos (indexados `__0`, `__1`, ...). No es necesario si el frontend y `/api` comparten origen. |
| `AllowedHosts` | No | `*` | Lista de hosts permitidos por ASP.NET Core (separados por `;`). |
| `ASPNETCORE_HTTP_PORTS` | No | `8080` (SDK) / `5000` (Compose) | Puerto HTTP en el que escucha Kestrel (o usar `ASPNETCORE_URLS`). |
| `TZ` | No | `America/Argentina/Buenos_Aires` | Zona horaria del proceso (definida por defecto en `backend/Dockerfile`). |

### Frontend (compilación y contenedor Nginx)

| Variable | Momento | Valor por defecto | Descripción |
| --- | --- | --- | --- |
| `VITE_API_URL` | Build (`npm run build` / `ARG`) | `/api` | URL base de la API. Mantener `/api` cuando un proxy inverso comparte origen; indicar URL completa (ej. `https://api.ejemplo.com/api`) si se despliegan en dominios distintos (configurando CORS en el backend). |
| `VITE_BASE_PATH` | Build (`npm run build` / `ARG`) | `/` | Ruta base pública de la SPA. Permite publicar bajo una subruta (ej. `/cardiologia/`). |
| `API_UPSTREAM` | Runtime (contenedor `frontend/Dockerfile`) | `http://api:5000` | Dirección interna hacia la cual Nginx reenvía `/api/`. |

---

## 3. Opción A — Despliegue con Docker Compose (`compose.prod.yml`)

El repositorio incluye un stack de referencia completo (`migrator`, `api`, `frontend` y `db`):

1. Crear `.env` a partir de la plantilla y completar las credenciales:

   ```bash
   cp .env.example .env
   ```

   Para generar `JWT_KEY`:

   ```bash
   openssl rand -base64 48
   ```

2. Construir y levantar los servicios:

   ```bash
   docker compose -f compose.prod.yml up -d --build
   ```

   El servicio `migrator` aplica automáticamente las migraciones de Entity Framework Core y finaliza antes de que arranque `api`. El contenedor `db` permanece aislado en la red interna de Docker sin exponer el puerto `5432` al host.

3. Verificar el estado:

   ```bash
   docker compose -f compose.prod.yml ps
   curl -fsS http://127.0.0.1:${APP_PORT:-80}/api/health
   ```

   Respuesta esperada (`HTTP 200`):

   ```json
   {"status":"Healthy","checks":{"database":"Healthy"}}
   ```

> Si se despliegan `backend/Dockerfile` y `frontend/Dockerfile` por separado (por ejemplo, en otro orquestador o contra un PostgreSQL externo), ajustar `ConnectionStrings__DefaultConnection` en el backend y `API_UPSTREAM` (o `VITE_API_URL`) en el frontend.

---

## 4. Opción B — Despliegue sin Docker (Linux o Windows)

Requisitos en el servidor de destino:

- **PostgreSQL** (versión 18 recomendada).
- **ASP.NET Core Runtime 10** (o Hosting Bundle en Windows/IIS).
- **Servidor web** para servir los archivos estáticos (Nginx, Apache, IIS o Caddy).
- En la máquina de compilación: **.NET SDK 10** y **Node.js 24+**.

### 1. Compilar y migrar el backend

```bash
dotnet publish backend/CardiologiaHGSM/src/CardiologiaHGSM.WebApi/CardiologiaHGSM.WebApi.csproj \
  -c Release \
  -o ./publish
```

*(El perfil de publicación excluye automáticamente `appsettings.Development.json`.)*

Con las variables de entorno configuradas (`ASPNETCORE_ENVIRONMENT=Production`, `ConnectionStrings__DefaultConnection`, `Jwt__Key`, `Seed__Admin__*`), ejecutar las migraciones y luego iniciar el servicio:

```bash
# Aplicar migraciones y salir
dotnet ./publish/CardiologiaHGSM.WebApi.dll --migrate

# Iniciar la API (recomendado gestionar con systemd en Linux o Servicio de Windows / IIS)
dotnet ./publish/CardiologiaHGSM.WebApi.dll
```

### 2. Compilar y publicar el frontend

```bash
npm --prefix frontend ci
npm --prefix frontend run build
```

Publicar el contenido de `frontend/dist/` en el servidor web configurando:

1. **Fallback SPA**: redirigir rutas inexistentes a `index.html` para que funcionen las recargas directas en rutas de React Router (ej. `/camas`, `/pacientes`).
2. **Enrutamiento de la API**:
   - **Mismo origen (recomendado)**: configurar un proxy inverso de `/api/` hacia el puerto interno de la API (por ejemplo `http://127.0.0.1:5000`), reenviando `Host`, `X-Real-IP`, `X-Forwarded-For` y `X-Forwarded-Proto`.
   - **Orígenes distintos**: compilar el frontend con `VITE_API_URL=https://<host-api>/api` y habilitar el origen del frontend en `Cors__OrigenesPermitidos__0` del backend.
3. **Caché**: `Cache-Control: no-cache` para `index.html` y caché largo inmutable para `/assets/`.

---

## 5. Primer arranque y seguridad

- En el primer inicio, `IdentitySeeder` crea los roles `Administrador` y `Usuario` y, si no existe ningún administrador, crea la cuenta configurada en `Seed__Admin__*`.
- La cuenta `Administrador` solo gestiona usuarios (`/usuarios`). Para operar la clínica diaria es necesario crear cuentas con rol **`Usuario`**, cargar las camas reales de UCO/Sala y los catálogos iniciales.
- Una vez creada la cuenta inicial, cambiar su contraseña desde **Mi cuenta** (y opcionalmente quitar `ADMIN_PASSWORD` / `Seed__Admin__Password` de la configuración).
- **HTTPS/TLS**: en entornos de red se recomienda terminar HTTPS en un proxy inverso delante de la aplicación (la API procesa `X-Forwarded-Proto` y `X-Forwarded-For` mediante `ForwardedHeaders`) o configurar Kestrel con certificado TLS directamente.
- **Seed de datos demo**: el comando `--seed-demo` está bloqueado en código fuera de `Development` y fallará automáticamente si se intenta ejecutar en producción.

---

## 6. Respaldos, migración entre servidores y actualizaciones

Debido a que el 100 % de los datos reside en PostgreSQL, los respaldos y las migraciones entre equipos (incluso entre Windows y Linux, o entre Docker y PostgreSQL nativo) se realizan mediante `pg_dump` y `pg_restore` en formato custom (`-Fc`).

### Exportar respaldo (PostgreSQL directo)

```bash
pg_dump -h <host> -U <usuario> -d <base> --format=custom --compress=9 --no-owner -f cardiologia_backup.dump
```

### Exportar respaldo (Docker Compose)

```bash
docker compose -f compose.prod.yml exec -T db \
  pg_dump -U <usuario> -d <base> --format=custom --compress=9 --no-owner \
  > cardiologia_backup.dump
```

### Restaurar en el mismo servidor o en uno nuevo

Detener la API durante la restauración para evitar conexiones activas y luego restaurar sobre la base destino:

```bash
# PostgreSQL directo
pg_restore -h <host> -U <usuario> -d <base> --clean --if-exists --no-owner cardiologia_backup.dump

# Docker Compose
docker compose -f compose.prod.yml stop api
docker compose -f compose.prod.yml exec -T db \
  pg_restore -U <usuario> -d <base> --clean --if-exists --no-owner \
  < cardiologia_backup.dump
docker compose -f compose.prod.yml start api
```

*(Si se migran los datos a un servidor distinto con otra `JWT_KEY`, todas las cuentas, contraseñas e historias clínicas se conservan intactas; los usuarios simplemente deberán iniciar sesión nuevamente).*

### Actualizar a una nueva versión

1. Generar un respaldo de la base de datos.
2. Actualizar el código/artefactos a la nueva versión.
3. Aplicar migraciones (`--migrate`) y reiniciar los servicios (en Docker Compose: `docker compose -f compose.prod.yml up -d --build`).
