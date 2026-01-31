# 🚀 Guía Rápida: Configuración con Servicios en la Nube

Versión simplificada para usar **Redis Cloud** y **Supabase** ya configurados, sin necesidad de Docker local.

## 📋 Prerrequisitos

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

3. **Git**:
   ```bash
   git --version
   ```

### Servicios en la Nube (Ya Configurados)

- ✅ **Supabase**: Base de datos PostgreSQL
- ✅ **Redis Cloud**: Para colas y sesiones
- ✅ **Variables de entorno**: Ya existen en archivos `.env`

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

## 🔧 Paso 3: Verificar Configuración de Servicios en la Nube

### 3.1 Verificar que las variables de entorno existen

Los archivos `.env` ya deberían estar configurados con Supabase y Redis Cloud:

```bash
# Verificar que existen los archivos
dir apps\api\.env
dir apps\web\.env
dir apps\worker\.env
```

### 3.2 Verificar configuración de base de datos

Si necesitas verificar la conexión a Supabase:

```bash
# Verificar conexión (opcional)
pnpm db:studio
```

Esto abrirá Prisma Studio en http://localhost:5555 para ver la base de datos.

## 🗄️ Paso 4: Configurar la Base de Datos

### 4.1 Generar el cliente Prisma

```bash
pnpm db:generate
```

Debe mostrar algo como:

```
✔ Generated Prisma Client (v5.22.0) to .\..\..\node_modules\.pnpm\@prisma+client
```

### 4.2 Ejecutar migraciones de base de datos

```bash
pnpm db:migrate
```

Verás algo como:

```
Datasource "db": PostgreSQL database "postgres", schema "public" at "aws-1-eu-central-1.pooler.supabase.com:6543"

Applying migration...
Running generate...
✔ Generated Prisma Client
```

### 4.3 Agregar datos de prueba (opcional pero recomendado)

```bash
cd packages/db
pnpm db:seed
cd ../..
```

Esto creará:

- ✅ Tenant de demo (`demo`)
- ✅ Usuario admin: `admin@demo.com` / `demo123`
- ✅ Roles: Admin y Member
- ✅ Todos los permisos de plataforma
- ✅ Suscripción profesional
- ✅ Módulos habilitados

## 🚀 Paso 5: Iniciar los Servidores de Desarrollo

### 5.1 Iniciar todos los servicios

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

### 5.2 Verificar que todo está funcionando

**Abrir una nueva terminal** y verificar cada servicio:

```bash
# Verificar API
curl http://localhost:4000/health
# Debe mostrar: {"status":"ok","timestamp":"...","uptime":...}

# Verificar aplicación web
curl http://localhost:3000 -I
# Debe mostrar status 200 OK
```

## 🌐 Paso 6: Acceder a la Aplicación

### 6.1 Abrir en el navegador

```
http://localhost:3000
```

Debes ver la página de inicio de Kameleon Platform con:

- Header con navegación
- Sección principal con "Build Your Next SaaS Product"
- Botones "Get Started Free" y "View Demo"

### 6.2 Funcionalidades disponibles para testing

- **Registro/Login**: Haz clic en "Log in" en el header
- **Navegación**: Explora las diferentes secciones
- **API**: Los endpoints tRPC están disponibles en `/trpc`

## 📊 Monitoreo y Verificación

### Servicios en la Nube

- **Supabase Dashboard**: https://supabase.com/dashboard
  - Revisa métricas de base de datos, conexiones, y logs
  - Gestiona usuarios y permisos

- **Redis Cloud Dashboard**: Verifica estado de Redis
  - Monitorea uso de memoria y conexiones
  - Revisa métricas de rendimiento

### Comandos útiles para monitorear

```bash
# Ver logs de la aplicación (en otra terminal)
pnpm dev

# Ver procesos corriendo
tasklist | findstr node

# Verificar health de API
curl http://localhost:4000/health
```

## 🔍 Troubleshooting Rápido

### Problema: "Database connection failed"

```bash
# Verificar variables de entorno
echo $env:DATABASE_URL

# Verificar conexión manualmente
pnpm db:studio
```

### Problema: "Redis connection failed"

```bash
# Verificar variables de entorno
echo $env:REDIS_URL

# Revisar logs del worker
# Los logs aparecerán en la terminal donde ejecutaste pnpm dev
```

### Problema: Puerto ocupado

```bash
# Ver qué proceso usa el puerto
netstat -ano | findstr :3000
netstat -ano | findstr :4000
# Mata el proceso: taskkill /PID <PID> /F
```

### Problema: Dependencias faltantes

```bash
# Limpiar y reinstalar
pnpm clean
pnpm install
```

## 🛑 Detener Todo

Cuando termines de trabajar:

```bash
# Detener servicios de desarrollo (Ctrl+C en la terminal donde ejecutaste pnpm dev)
# Los servicios en la nube (Supabase/Redis) siguen activos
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
```

## 🎯 Checklist de Verificación

Antes de considerar que todo está funcionando:

- [ ] Node.js 20+ instalado
- [ ] pnpm instalado
- [ ] Dependencias instaladas
- [ ] Variables de entorno configuradas (Supabase + Redis Cloud)
- [ ] Base de datos migrada
- [ ] Servidores iniciados (puertos 3000, 4000)
- [ ] Aplicación accesible en navegador
- [ ] API responde a health checks

## 💡 Ventajas de Esta Configuración

- 🚀 **Más rápido**: Sin esperar a que Docker inicie
- ☁️ **Escalable**: Servicios en la nube listos para producción
- 🔧 **Mantenimiento cero**: Supabase y Redis Cloud manejan backups y escalado
- 🌍 **Acceso remoto**: Puedes acceder desde cualquier lugar
- 📊 **Monitoreo**: Dashboards web para supervisar servicios

## 🔗 Enlaces Útiles

- [Supabase Dashboard](https://supabase.com/dashboard) - Gestiona base de datos
- [Redis Cloud Dashboard](https://redis.com) - Monitorea Redis
- [Prisma Studio](http://localhost:5555) - Interfaz gráfica de BD

¡Ahora tienes el proyecto funcionando con **infraestructura en la nube**! 🎉
