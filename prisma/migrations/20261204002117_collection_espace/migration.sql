-- CreateEnum
CREATE TYPE "Espace" AS ENUM ('PATIENT', 'MEDECIN', 'CLINIQUE');

-- AlterTable
ALTER TABLE "Collection" ADD COLUMN     "espace" "Espace" NOT NULL DEFAULT 'PATIENT';
