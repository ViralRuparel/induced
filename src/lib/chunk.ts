export interface ChunkOptions {
  chunkSize?: number;
  chunkOverlap?: number;
}

export interface ChunkResult {
  content: string;
  start: number;
  end: number;
  page?: number;
}

const DEFAULT_CHUNK_SIZE = 800;
const DEFAULT_CHUNK_OVERLAP = 200;

export function chunkText(
  text: string,
  options: ChunkOptions = {},
  page?: number
): ChunkResult[] {
  const chunkSize = options.chunkSize ?? DEFAULT_CHUNK_SIZE;
  const overlap = options.chunkOverlap ?? DEFAULT_CHUNK_OVERLAP;

  const chunks: ChunkResult[] = [];
  let start = 0;

  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);
    const chunkText = text.slice(start, end);
    chunks.push({
      content: chunkText,
      start,
      end,
      page,
    });
    if (end === text.length) break;
    start = end - overlap;
  }

  return chunks;
}
