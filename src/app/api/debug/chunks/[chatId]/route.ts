import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface Params {
  params: {
    chatId: string;
  };
}

export async function GET(_: Request, { params }: Params) {
  try {
    const { chatId } = await params;

    const chunks = await prisma.chunk.findMany({
      where: { chatId },
      include: {
        file: {
          select: {
            filename: true,
            mimeType: true,
          },
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    const debugInfo = chunks.map((chunk, index) => ({
      index,
      id: chunk.id,
      filename: chunk.file.filename,
      contentLength: chunk.content.length,
      contentPreview: chunk.content.slice(0, 200) + "...",
      page: chunk.page,
      startChar: chunk.startChar,
      endChar: chunk.endChar,
      hasEmbedding: chunk.embedding && chunk.embedding.length > 0,
      embeddingDimensions: chunk.embedding ? chunk.embedding.length : 0,
    }));

    return NextResponse.json({
      chatId,
      totalChunks: chunks.length,
      chunks: debugInfo,
    });
  } catch (error) {
    console.error("Debug error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
