-- Advanced RBAC Schema Migration
-- Adds: RoleScope enum, PermissionCategory enum, new fields on Role and Permission

-- Create RoleScope enum
CREATE TYPE "role_scope" AS ENUM ('global', 'tenant', 'resource');

-- Create PermissionCategory enum
CREATE TYPE "permission_category" AS ENUM ('action', 'field', 'ui');

-- Add scope column to roles table (with default for existing rows)
ALTER TABLE "roles" ADD COLUMN "scope" "role_scope" NOT NULL DEFAULT 'tenant';

-- Make tenant_id nullable on roles (for global roles)
ALTER TABLE "roles" ALTER COLUMN "tenant_id" DROP NOT NULL;

-- Add new columns to permissions table
ALTER TABLE "permissions" ADD COLUMN "category" "permission_category" NOT NULL DEFAULT 'action';
ALTER TABLE "permissions" ADD COLUMN "resource_type" VARCHAR(50);
ALTER TABLE "permissions" ADD COLUMN "is_system" BOOLEAN NOT NULL DEFAULT false;

-- Add index on scope
CREATE INDEX "roles_scope_idx" ON "roles"("scope");

-- Add index on category
CREATE INDEX "permissions_category_idx" ON "permissions"("category");
