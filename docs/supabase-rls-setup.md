# Supabase Storage RLS Policies - Guía de Configuración

## 📋 Requisitos Previos

- ✅ Bucket `tenant-files` creado (ya lo tienes)
- Acceso al SQL Editor de Supabase

---

## 🔧 Paso a Paso

### Paso 1: Ir al SQL Editor

1. En el panel izquierdo de Supabase, haz clic en **SQL Editor**
2. Haz clic en **+ New Query**

### Paso 2: Ejecutar el Script de Políticas

Copia y pega el siguiente script completo:

```sql
-- ================================================
-- SUPABASE STORAGE RLS POLICIES
-- Bucket: tenant-files
-- ================================================

-- 1. Política de LECTURA (SELECT)
-- Los usuarios solo pueden leer archivos de su tenant
CREATE POLICY "tenant_files_select_policy"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'tenant-files'
  AND (
    -- Extraer tenant_id del path (primer segmento)
    auth.uid()::text = (storage.foldername(name))[1]
    OR
    -- Permitir acceso con service key (para API backend)
    auth.role() = 'service_role'
  )
);

-- 2. Política de INSERCIÓN (INSERT)
-- Los usuarios solo pueden subir a su carpeta de tenant
CREATE POLICY "tenant_files_insert_policy"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'tenant-files'
  AND (
    -- El path debe empezar con su tenant_id
    (storage.foldername(name))[1] = auth.uid()::text
    OR
    -- Permitir con service key
    auth.role() = 'service_role'
  )
);

-- 3. Política de ACTUALIZACIÓN (UPDATE)
-- Los usuarios solo pueden actualizar archivos de su tenant
CREATE POLICY "tenant_files_update_policy"
ON storage.objects
FOR UPDATE
USING (
  bucket_id = 'tenant-files'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR
    auth.role() = 'service_role'
  )
);

-- 4. Política de ELIMINACIÓN (DELETE)
-- Los usuarios solo pueden eliminar archivos de su tenant
CREATE POLICY "tenant_files_delete_policy"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'tenant-files'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR
    auth.role() = 'service_role'
  )
);
```

### Paso 3: Ejecutar el Script

1. Haz clic en el botón **Run** (o Ctrl+Enter)
2. Deberías ver: "Success. No rows returned"

### Paso 4: Verificar las Políticas

1. Ve a **Storage** → **Policies** (pestaña al lado de Buckets)
2. Deberías ver las 4 políticas creadas

---

## 🔐 Políticas Alternativas (Si usas JWT personalizado)

Si tu aplicación usa tokens JWT personalizados con `tenant_id` en los claims:

```sql
-- ================================================
-- POLÍTICAS CON CUSTOM JWT CLAIMS (tenant_id)
-- ================================================

-- Limpiar políticas anteriores (si existen)
DROP POLICY IF EXISTS "tenant_files_select_policy" ON storage.objects;
DROP POLICY IF EXISTS "tenant_files_insert_policy" ON storage.objects;
DROP POLICY IF EXISTS "tenant_files_update_policy" ON storage.objects;
DROP POLICY IF EXISTS "tenant_files_delete_policy" ON storage.objects;

-- SELECT: Leer archivos del tenant
CREATE POLICY "tenant_files_select_policy"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'tenant-files'
  AND (
    -- tenant_id del JWT coincide con el primer folder del path
    (storage.foldername(name))[1] = (auth.jwt() ->> 'tenant_id')
    OR
    auth.role() = 'service_role'
  )
);

-- INSERT: Subir archivos al tenant
CREATE POLICY "tenant_files_insert_policy"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'tenant-files'
  AND (
    (storage.foldername(name))[1] = (auth.jwt() ->> 'tenant_id')
    OR
    auth.role() = 'service_role'
  )
);

-- UPDATE: Actualizar archivos del tenant
CREATE POLICY "tenant_files_update_policy"
ON storage.objects
FOR UPDATE
USING (
  bucket_id = 'tenant-files'
  AND (
    (storage.foldername(name))[1] = (auth.jwt() ->> 'tenant_id')
    OR
    auth.role() = 'service_role'
  )
);

-- DELETE: Eliminar archivos del tenant
CREATE POLICY "tenant_files_delete_policy"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'tenant-files'
  AND (
    (storage.foldername(name))[1] = (auth.jwt() ->> 'tenant_id')
    OR
    auth.role() = 'service_role'
  )
);
```

---

## ⚠️ Política Simplificada (Para Desarrollo)

Si quieres una política más simple para desarrollo:

```sql
-- SOLO PARA DESARROLLO - Permite acceso con service_role
CREATE POLICY "dev_allow_service_role"
ON storage.objects
FOR ALL
USING (auth.role() = 'service_role')
WITH CHECK (auth.role() = 'service_role');
```

Esta política permite que tu API (usando el service key) tenga acceso total, mientras que el acceso directo del cliente está bloqueado.

---

## 🧪 Probar las Políticas

### Desde la API (Backend)

```typescript
// Esto debería funcionar (usa service key)
const { data, error } = await supabase.storage
  .from('tenant-files')
  .upload('tenant-123/test.txt', file);
```

### Verificar en Supabase

1. Ve a **Storage** → **tenant-files**
2. Intenta subir un archivo manualmente
3. Debería bloquearse si no hay sesión

---

## 📊 Resumen de Políticas

| Operación | Política                   | Condición                  |
| --------- | -------------------------- | -------------------------- |
| SELECT    | tenant_files_select_policy | path empieza con tenant_id |
| INSERT    | tenant_files_insert_policy | path empieza con tenant_id |
| UPDATE    | tenant_files_update_policy | path empieza con tenant_id |
| DELETE    | tenant_files_delete_policy | path empieza con tenant_id |

---

## 🔗 Referencias

- [Supabase Storage Policies](https://supabase.com/docs/guides/storage/security/access-control)
- [RLS Policies](https://supabase.com/docs/guides/auth/row-level-security)
