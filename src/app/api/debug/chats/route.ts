import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const chats = await prisma.chat.findMany({
      include: {
        files: {
          select: {
            filename: true,
            mimeType: true,
          },
        },
        _count: {
          select: {
            messages: true,
            chunks: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 10,
    });

    const chatSummary = chats.map((chat) => ({
      id: chat.id,
      title: chat.title,
      createdAt: chat.createdAt,
      files: chat.files.map((f) => f.filename),
      messageCount: chat._count.messages,
      chunkCount: chat._count.chunks,
    }));

    return NextResponse.json({
      totalChats: chats.length,
      chats: chatSummary,
    });
  } catch (error) {
    console.error("Debug chats error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
