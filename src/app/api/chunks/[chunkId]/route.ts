import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface Params {
  params: {
    chunkId: string;
  };
}

export async function GET(_: Request, { params }: Params) {
  try {
    const { chunkId } = await params;

    const chunk = await prisma.chunk.findUnique({
      where: { id: chunkId },
      include: {
        file: {
          select: {
            id: true,
            filename: true,
            mimeType: true,
            pageCount: true,
          },
        },
      },
    });

    if (!chunk) {
      return NextResponse.json({ error: "Chunk not found" }, { status: 404 });
    }

    return NextResponse.json({ chunk });
  } catch (error) {
    console.error("Error fetching chunk:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
