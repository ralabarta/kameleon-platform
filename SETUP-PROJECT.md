# 🚀 Guía Completa: Configuración Manual de Kameleon Platform

Esta guía te ayudará a configurar y ejecutar el proyecto **Kameleon Platform** desde cero, paso a paso. Sigue cada sección en orden para asegurar que todo funcione correctamente.

## 📋 Prerrequisitos

Antes de comenzar, verifica que tienes instaladas estas herramientas:

### Verificar Instalaciones

1. **Node.js** (versión 20 o superior):

   ```bash
   node --version
   ```

   Debe mostrar algo como: `v20.19.6`

2. **pnpm** (Package Manager):

   ```bash
   pnpm --version
   ```

   Debe mostrar algo como: `8.12.0`

3. **Docker** y **Docker Compose**:

   ```bash
   docker --version
   docker compose version
   ```

   Docker debe mostrar algo como: `Docker version 29.1.2`
   Docker Compose debe mostrar algo como: `Docker Compose version v2.40.3`

4. **Git**:
   ```bash
   git --version
   ```

### Si falta algo, instala:

- **Node.js**: Descarga desde https://nodejs.org/ (versión LTS)
- **pnpm**: Ejecuta `npm install -g pnpm`
- **Docker**: Descarga desde https://www.docker.com/products/docker-desktop

## 📁 Paso 1: Clonar y Preparar el Proyecto

### 1.1 Navegar al directorio donde quieres trabajar

```bash
# Crea un directorio para tus proyectos (si no existe)
mkdir C:\develop
cd C:\develop
```

### 1.2 Clonar el repositorio

```bash
git clone <URL_DEL_REPOSITORIO> kameleon-platform
cd kameleon-platform
```

### 1.3 Verificar que estamos en el directorio correcto

```bash
# Debes ver archivos como package.json, turbo.json, etc.
dir
```

## 📦 Paso 2: Instalar Dependencias

### 2.1 Instalar dependencias del proyecto

```bash
pnpm install
```

Este comando puede tardar varios minutos. Verás algo como:

```
Scope: all 10 workspace projects
Packages: +XXX
Done in X.Xs
```

### 2.2 Verificar instalación

```bash
# Debe mostrar la estructura de workspaces
pnpm --version
```

## 🐳 Paso 3: Configurar Servicios de Infraestructura

### 3.1 Iniciar servicios Docker (PostgreSQL + Redis)

```bash
docker compose -f infra/docker/docker-compose.yml up -d
```

Verás algo como:

```
time="..." level=warning msg="version is obsolete..."
Container kameleon-postgres  Starting
Container kameleon-redis     Starting
Container kameleon-postgres  Started
Container kameleon-redis     Started
```

### 3.2 Verificar que los servicios están corriendo

```bash
docker compose -f infra/docker/docker-compose.yml ps
```

Debe mostrar:

```
NAME                IMAGE                COMMAND                  SERVICE    CREATED          STATUS                    PORTS
kameleon-postgres   postgres:15-alpine   "docker-entrypoint.s…"   postgres   1 minute ago     Up 1 minute (healthy)     0.0.0.0:5432->5432/tcp
kameleon-redis      redis:7-alpine       "docker-entrypoint.s…"   redis      1 minute ago     Up 1 minute (healthy)     0.0.0.0:6379->6379/tcp
```

### 3.3 Esperar a que los servicios estén listos

```bash
# Espera 10-15 segundos para que PostgreSQL y Redis estén completamente listos
timeout /t 15 /nobreak
```

## 🔧 Paso 4: Configurar Variables de Entorno

### 4.1 Crear archivos de configuración

**Para la API (apps/api/.env)**:

```bash
# Crear el archivo de configuración para la API
notepad apps/api/.env
```

Pega este contenido en el archivo y guárdalo:

```env
# Kameleon Platform API - Local Development Environment

# Server Configuration
PORT=4000
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000

# Database Configuration
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/kameleon_dev
DIRECT_URL=postgresql://postgres:postgres@localhost:5432/kameleon_dev

# Redis Configuration
REDIS_URL=redis://localhost:6379

# Authentication Configuration
NEXTAUTH_SECRET=your-secret-key-here-change-this-in-production
NEXTAUTH_URL=http://localhost:3000

# Better Auth Configuration
BETTER_AUTH_SECRET=your-better-auth-secret-here-change-this-in-production
BETTER_AUTH_URL=http://localhost:4000

# Billing Configuration (opcional para desarrollo)
# STRIPE_SECRET_KEY=sk_test_...
# STRIPE_PUBLISHABLE_KEY=pk_test_...

# Email Configuration (opcional - usa console para desarrollo)
# SMTP_HOST=
# SMTP_PORT=
# SMTP_USER=
# SMTP_PASS=
```

**Para la aplicación web (apps/web/.env)**:

```bash
# Crear el archivo de configuración para la web
notepad apps/web/.env
```

Pega este contenido:

```env
# Kameleon Platform Web - Local Development Environment

# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:4000

# Next.js Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Environment
NODE_ENV=development
```

**Para el worker (apps/worker/.env)**:

```bash
# Crear el archivo de configuración para el worker
notepad apps/worker/.env
```

Pega este contenido:

```env
# Kameleon Platform Worker - Local Development Environment

# Database Configuration
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/kameleon_dev

# Redis Configuration
REDIS_URL=redis://localhost:6379

# Environment
NODE_ENV=development

# Email Configuration (console para desarrollo)
EMAIL_PROVIDER=console

# Queue Configuration
QUEUE_PREFIX=dev-
```

## 🗄️ Paso 5: Configurar la Base de Datos

### 5.1 Generar el cliente Prisma

```bash
pnpm db:generate
```

Debe mostrar algo como:

```
✔ Generated Prisma Client (v5.22.0) to ...
```

### 5.2 Ejecutar migraciones de base de datos

```bash
pnpm db:migrate
```

Verás algo como:

```
Datasource "db": PostgreSQL database "kameleon_dev", schema "public" at "localhost:5432"

Applying migration...
Running generate...
✔ Generated Prisma Client
```

### 5.3 Verificar la conexión a la base de datos

```bash
pnpm db:studio
```

Esto abrirá Prisma Studio en http://localhost:5555 (puedes cerrarlo con Ctrl+C)

## 🚀 Paso 6: Iniciar los Servidores de Desarrollo

### 6.1 Iniciar todos los servicios

```bash
pnpm dev
```

Este comando iniciará:

- **Aplicación Web (Next.js)**: http://localhost:3000
- **API (tRPC/Express)**: http://localhost:4000
- **Worker (BullMQ)**: Procesos en background

Verás logs como:

```
• Running dev in 9 packages
@kameleon/web:dev:   ▲ Next.js 14.2.35
@kameleon/web:dev:   - Local:        http://localhost:3000
@kameleon/api:dev: 🚀 Kameleon Platform API Server
@kameleon/api:dev: 📡 Server listening on port 4000
@kameleon/worker:dev: 🔧 Kameleon Platform Worker
```

### 6.2 Verificar que todo está funcionando

**Abrir una nueva terminal** y verificar cada servicio:

```bash
# Verificar API
curl http://localhost:4000/health
# Debe mostrar: {"status":"ok","timestamp":"...","uptime":...}

# Verificar aplicación web
curl http://localhost:3000 -I
# Debe mostrar status 200 OK
```

## 🌐 Paso 7: Acceder a la Aplicación

### 7.1 Abrir en el navegador

```
http://localhost:3000
```

Debes ver la página de inicio de Kameleon Platform con:

- Header con navegación
- Sección principal con "Build Your Next SaaS Product"
- Botones "Get Started Free" y "View Demo"

### 7.2 Funcionalidades disponibles para testing

- **Registro/Login**: Haz clic en "Log in" en el header
- **Navegación**: Explora las diferentes secciones
- **API**: Los endpoints tRPC están disponibles en `/trpc`

## 🔍 Paso 8: Monitoreo y Troubleshooting

### 8.1 Comandos útiles para monitorear

```bash
# Ver estado de servicios Docker
docker compose -f infra/docker/docker-compose.yml ps

# Ver logs de Docker
docker compose -f infra/docker/docker-compose.yml logs -f

# Ver logs de la aplicación (en otra terminal)
pnpm dev

# Ver estado de procesos
tasklist | findstr node
```

### 8.2 Si algo no funciona

**Problema: Puerto ocupado**

```bash
# Ver qué proceso usa el puerto
netstat -ano | findstr :3000
netstat -ano | findstr :4000
# Mata el proceso: taskkill /PID <PID> /F
```

**Problema: Base de datos no conecta**

```bash
# Reiniciar servicios Docker
docker compose -f infra/docker/docker-compose.yml down
docker compose -f infra/docker/docker-compose.yml up -d

# Esperar y verificar
timeout /t 10
docker compose -f infra/docker/docker-compose.yml ps
```

**Problema: Dependencias faltantes**

```bash
# Limpiar y reinstalar
pnpm clean
pnpm install
```

## 🛑 Paso 9: Detener Todo

Cuando termines de trabajar:

```bash
# Detener servicios de desarrollo (Ctrl+C en la terminal donde ejecutaste pnpm dev)

# Detener servicios Docker
docker compose -f infra/docker/docker-compose.yml down

# Opcional: Limpiar volúmenes Docker
docker compose -f infra/docker/docker-compose.yml down -v
```

## 📚 Comandos de Desarrollo Comunes

```bash
# Desarrollar normalmente
pnpm dev

# Ejecutar tests
pnpm test

# Verificar tipos
pnpm type-check

# Formatear código
pnpm format

# Ejecutar linter
pnpm lint

# Generar base de datos
pnpm db:generate

# Migrar base de datos
pnpm db:migrate

# Abrir Prisma Studio
pnpm db:studio

# Build para producción
pnpm build
```

## 🎯 Checklist de Verificación

Antes de considerar que todo está funcionando:

- [ ] Node.js 20+ instalado
- [ ] pnpm instalado
- [ ] Docker corriendo
- [ ] Servicios Docker activos (PostgreSQL + Redis)
- [ ] Dependencias instaladas
- [ ] Variables de entorno configuradas
- [ ] Base de datos migrada
- [ ] Servidores iniciados (puertos 3000, 4000)
- [ ] Aplicación accesible en navegador
- [ ] API responde a health checks

## 🚨 Problemas Comunes y Soluciones

### "pnpm command not found"

```bash
npm install -g pnpm
```

### "docker command not found"

- Instala Docker Desktop desde https://www.docker.com/products/docker-desktop

### "Port already in use"

```bash
# Ver qué usa el puerto
netstat -ano | findstr :3000
# Mata el proceso
taskkill /PID <PID> /F
```

### "Database connection failed"

```bash
# Reinicia Docker services
docker compose -f infra/docker/docker-compose.yml down
docker compose -f infra/docker/docker-compose.yml up -d
timeout /t 15
```

### "Prisma client not generated"

```bash
pnpm db:generate
```

## 📞 Soporte

Si encuentras problemas:

1. Verifica que seguiste todos los pasos en orden
2. Revisa los logs de error en la terminal
3. Verifica el estado de los servicios Docker
4. Asegúrate de que los puertos 3000, 4000, 5432, 6379 estén libres

¡Ahora tienes el control completo sobre el proyecto! 🎉
