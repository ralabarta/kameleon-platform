-- AlterTable
ALTER TABLE "backup_jobs" ADD COLUMN     "auth_tag" VARCHAR(32),
ADD COLUMN     "checksum" VARCHAR(64),
ADD COLUMN     "encryption_iv" VARCHAR(32),
ADD COLUMN     "is_encrypted" BOOLEAN NOT NULL DEFAULT true;
