/*
  Warnings:

  - Added the required column `chatId` to the `Chunk` table without a default value. This is not possible if the table is not empty.
  - Added the required column `chatId` to the `File` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."Chunk" ADD COLUMN     "chatId" TEXT NOT NULL,
ADD COLUMN     "embedding" DOUBLE PRECISION[];

-- AlterTable
ALTER TABLE "public"."Citation" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "public"."File" ADD COLUMN     "chatId" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "Chunk_fileId_idx" ON "public"."Chunk"("fileId");

-- CreateIndex
CREATE INDEX "Chunk_chatId_idx" ON "public"."Chunk"("chatId");

-- CreateIndex
CREATE INDEX "Chunk_fileId_page_idx" ON "public"."Chunk"("fileId", "page");

-- CreateIndex
CREATE INDEX "File_chatId_idx" ON "public"."File"("chatId");

-- AddForeignKey
ALTER TABLE "public"."File" ADD CONSTRAINT "File_chatId_fkey" FOREIGN KEY ("chatId") REFERENCES "public"."Chat"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Chunk" ADD CONSTRAINT "Chunk_chatId_fkey" FOREIGN KEY ("chatId") REFERENCES "public"."Chat"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
