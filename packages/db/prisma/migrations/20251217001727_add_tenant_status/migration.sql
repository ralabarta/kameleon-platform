-- CreateEnum
CREATE TYPE "tenant_status" AS ENUM ('active', 'deactivated', 'archived');

-- AlterTable
ALTER TABLE "tenants" ADD COLUMN     "archived_at" TIMESTAMPTZ,
ADD COLUMN     "status" "tenant_status" NOT NULL DEFAULT 'active';

-- CreateIndex
CREATE INDEX "tenants_status_idx" ON "tenants"("status");
