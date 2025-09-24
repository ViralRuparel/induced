import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { answerQuestion, persistMessage } from "@/lib/answer";

interface Params {
  params: {
    chatId: string;
  };
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { chatId } = await params;
    const body = await request.json();
    const { question } = body;

    if (!question || typeof question !== "string" || !question.trim()) {
      return NextResponse.json(
        { error: "Question is required" },
        { status: 400 }
      );
    }

    // Verify chat exists
    const chat = await prisma.chat.findUnique({
      where: { id: chatId },
    });

    if (!chat) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    }

    // Check if chat has any files
    const fileCount = await prisma.file.count({
      where: { chatId },
    });

    if (fileCount === 0) {
      return NextResponse.json(
        { error: "Please upload files before asking questions" },
        { status: 400 }
      );
    }

    // Save user question
    const userMessage = await persistMessage({
      chatId,
      role: "user",
      content: question.trim(),
    });

    // Get AI answer with citations
    const { answer, cited } = await answerQuestion({
      chat,
      question: question.trim(),
    });

    // Prepare citations for database
    const citations = cited.map((item, index) => ({
      chunkId: item.chunk.id,
      index,
      quote: item.chunk.content.slice(0, 200) + "...",
    }));

    // Save assistant response with citations
    const assistantMessage = await persistMessage({
      chatId,
      role: "assistant",
      content: answer,
      citations,
    });

    // Return both messages with proper citation format for frontend
    const messages = [
      {
        id: userMessage.id,
        role: userMessage.role,
        content: userMessage.content,
        createdAt: userMessage.createdAt,
      },
      {
        id: assistantMessage.id,
        role: assistantMessage.role,
        content: assistantMessage.content,
        createdAt: assistantMessage.createdAt,
        citations: assistantMessage.citations.map((citation) => ({
          id: citation.id,
          chunkId: citation.chunkId,
          index: citation.index,
          quote: citation.quote,
        })),
      },
    ];

    return NextResponse.json({ messages });
  } catch (error) {
    console.error("Question answering error:", error);

    // Try to save an error message
    try {
      const { chatId } = await params;
      const errorMessage = await persistMessage({
        chatId,
        role: "assistant",
        content:
          "I'm sorry, I encountered an error while processing your question. Please try again.",
      });

      return NextResponse.json({
        messages: [
          {
            id: errorMessage.id,
            role: errorMessage.role,
            content: errorMessage.content,
            createdAt: errorMessage.createdAt,
          },
        ],
      });
    } catch {
      // If we can't even save an error message, return a generic error
      return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
    }
  }
}
