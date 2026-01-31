-- CreateTable
CREATE TABLE "platform_modules" (
    "id" UUID NOT NULL,
    "module_key" VARCHAR(50) NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "status" VARCHAR(20) NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "platform_modules_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "platform_modules_module_key_key" ON "platform_modules"("module_key");

-- CreateIndex
CREATE INDEX "platform_modules_enabled_idx" ON "platform_modules"("enabled");

-- CreateIndex
CREATE INDEX "platform_modules_status_idx" ON "platform_modules"("status");
