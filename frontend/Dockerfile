# --- ETAPA 1: COMPILACIÓN ---
FROM node:26-alpine AS build
WORKDIR /app

# Parámetros opcionales de compilación para despliegues con API en otro origen o bajo una subruta
ARG VITE_API_URL=/api
ARG VITE_BASE_PATH=/
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_BASE_PATH=$VITE_BASE_PATH

# Copiamos package.json y package-lock.json para cachear dependencias
COPY package*.json ./
RUN npm ci

# Copiamos el código fuente y generamos el bundle estático en /app/dist
COPY . .
RUN npm run build

# --- ETAPA 2: PRODUCCIÓN ---
FROM nginx:1-alpine AS prod

# Upstream de la API en tiempo de ejecución (la imagen oficial sustituye ${API_UPSTREAM} al iniciar)
ENV API_UPSTREAM=http://api:5000
ENV NGINX_ENVSUBST_FILTER=^API_UPSTREAM$

# Plantilla de Nginx para el SPA fallback y el proxy /api/
COPY nginx.conf /etc/nginx/templates/default.conf.template

# Copiamos los archivos compilados desde la etapa "build"
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
