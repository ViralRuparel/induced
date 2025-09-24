import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { chatId, query } = body;

    if (!chatId || !query) {
      return NextResponse.json(
        { error: "chatId and query required" },
        { status: 400 }
      );
    }

    // Get all chunks for this chat
    const chunks = await prisma.chunk.findMany({
      where: { chatId },
      include: { file: true },
    });

    // Search for financial terms
    const queryLower = query.toLowerCase();
    const financialTerms = [
      "tev",
      "ntm",
      "revenue",
      "total revenue",
      "enterprise value",
      "multiple",
      "sales",
    ];

    const results = chunks
      .map((chunk, index) => {
        const content = chunk.content.toLowerCase();
        const matchedTerms = financialTerms.filter((term) =>
          content.includes(term)
        );
        const hasNumbers =
          /\$[\d,]+|\d+\.?\d*\s*(million|billion|m|b)|\d+\.?\d*x|\d{4}/.test(
            content
          );

        return {
          chunkIndex: index,
          filename: chunk.file.filename,
          contentPreview: chunk.content.slice(0, 300),
          matchedFinancialTerms: matchedTerms,
          hasNumericalData: hasNumbers,
          relevanceScore: matchedTerms.length + (hasNumbers ? 1 : 0),
        };
      })
      .sort((a, b) => b.relevanceScore - a.relevanceScore);

    return NextResponse.json({
      chatId,
      query,
      totalChunks: chunks.length,
      filesInChat: [...new Set(chunks.map((c) => c.file.filename))],
      searchResults: results.slice(0, 10), // Top 10 most relevant
    });
  } catch (error) {
    console.error("Debug search error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
