-- AlterTable
ALTER TABLE "Conference" ADD COLUMN     "latitude" DOUBLE PRECISION,
ADD COLUMN     "longitude" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "Registration" ADD COLUMN     "showFacebook" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "showLinkedin" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "avatarKey" TEXT,
ADD COLUMN     "avatarMime" TEXT,
ADD COLUMN     "facebookUrl" TEXT,
ADD COLUMN     "linkedinUrl" TEXT;
