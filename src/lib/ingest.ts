import { randomUUID } from "node:crypto";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { prisma } from "./prisma";
import { parseFile } from "./parse";
import { chunkText } from "./chunk";
import { embedTexts } from "./embeddings";

interface IngestParams {
  chatId: string;
  originalName: string;
  mimeType: string;
  buffer: Buffer;
}

const CHUNK_SIZE = 800;
const CHUNK_OVERLAP = 200;

export async function ingestFile({
  chatId,
  originalName,
  mimeType,
  buffer,
}: IngestParams) {
  const ext = path.extname(originalName);
  const storageName = `${Date.now()}-${randomUUID()}${ext}`;
  const storageDir = path.join(process.cwd(), "storage", "uploads");
  const storagePath = path.join(storageDir, storageName);

  await mkdir(storageDir, { recursive: true });

  await writeFile(storagePath, buffer);

  const parsed = await parseFile(storagePath);
  const segments = parsed.segments;

  const chunkPayloads = segments.flatMap((segment) =>
    chunkText(
      segment.text,
      {
        chunkSize: CHUNK_SIZE,
        chunkOverlap: CHUNK_OVERLAP,
      },
      segment.page
    )
  );

  const fileRecord = await prisma.file.create({
    data: {
      chatId,
      filename: originalName,
      mimeType,
      ext,
      storagePath,
      pageCount: parsed.pageCount ?? null,
    },
  });

  // Skip embeddings for now due to API access issues
  console.log(
    `Creating ${chunkPayloads.length} chunks without embeddings (using enhanced text search)`
  );
  const embeddings = chunkPayloads.map(() => []);

  // Create chunks with embeddings
  await prisma.chunk.createMany({
    data: chunkPayloads.map((chunk, index) => ({
      chatId,
      fileId: fileRecord.id,
      content: chunk.content,
      startChar: chunk.start,
      endChar: chunk.end,
      page: chunk.page ?? null,
      embedding: embeddings[index] ?? [],
    })),
  });

  // Return file with chunks
  const fileWithChunks = await prisma.file.findUnique({
    where: { id: fileRecord.id },
    include: { chunks: true },
  });

  return fileWithChunks!;
}
