-- CreateTable
CREATE TABLE "backup_jobs" (
    "id" UUID NOT NULL,
    "filename" VARCHAR(255) NOT NULL,
    "size" BIGINT,
    "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "type" VARCHAR(20) NOT NULL DEFAULT 'manual',
    "error" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ,
    "created_by_id" UUID,

    CONSTRAINT "backup_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "backup_schedules" (
    "id" UUID NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "cron_expression" VARCHAR(100) NOT NULL,
    "retention_days" INTEGER NOT NULL DEFAULT 30,
    "last_run_at" TIMESTAMPTZ,
    "next_run_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "backup_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "backup_jobs_status_idx" ON "backup_jobs"("status");

-- CreateIndex
CREATE INDEX "backup_jobs_created_at_idx" ON "backup_jobs"("created_at");
