-- AlterTable
ALTER TABLE "GamePlayer" ADD COLUMN     "guestId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "GamePlayer_gameId_guestId_key" ON "GamePlayer"("gameId", "guestId");
