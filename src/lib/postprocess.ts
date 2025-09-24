import type { Chunk, Citation, Message } from "@prisma/client";

export interface MessageWithCitations extends Message {
  citations: Array<Citation & { chunk: Chunk }>;
}

export function buildCitedAnswer(
  answer: string,
  citations: Array<{ chunk: Chunk; score: number; quote?: string }>
): MessageWithCitations {
  const message = {
    id: crypto.randomUUID(),
    createdAt: new Date(),
    role: "assistant" as const,
    content: answer,
    chatId: "temporary",
  } satisfies Message;

  const citationRecords = citations.map((citation, index) => ({
    id: crypto.randomUUID(),
    messageId: message.id,
    chunkId: citation.chunk.id,
    index,
    quote: citation.quote ?? citation.chunk.content.slice(0, 280),
    createdAt: new Date(),
    chunk: citation.chunk,
  }));

  return {
    ...message,
    citations: citationRecords,
  };
}
