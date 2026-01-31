-- AddEmailVerifiedColumn
-- This migration adds the missing email_verified column to the users table

ALTER TABLE "users" ADD COLUMN "email_verified" TIMESTAMPTZ(6);
