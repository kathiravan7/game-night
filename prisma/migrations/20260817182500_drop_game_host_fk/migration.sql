-- DropForeignKey
ALTER TABLE "Game" DROP CONSTRAINT "Game_hostId_fkey";

-- AlterTable
ALTER TABLE "Game" DROP COLUMN "hostGuestName",
DROP COLUMN "hostId";
