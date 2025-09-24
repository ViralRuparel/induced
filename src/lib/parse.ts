import path from "node:path";
import { readFile } from "node:fs/promises";
import { parse } from "node-html-parser";

export interface ParsedSegment {
  text: string;
  page?: number;
}

export interface ParsedDocument {
  mimeType: string;
  segments: ParsedSegment[];
  pageCount?: number;
}

export async function parseFile(filePath: string): Promise<ParsedDocument> {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".pdf") {
    return parsePdf(filePath);
  }
  if (ext === ".md" || ext === ".markdown") {
    return parseMarkdown(filePath);
  }
  if (ext === ".html" || ext === ".htm") {
    return parseHtml(filePath);
  }

  throw new Error(`Unsupported file extension: ${ext}`);
}

async function parseMarkdown(filePath: string): Promise<ParsedDocument> {
  const raw = await readFile(filePath, "utf8");

  // Better markdown cleaning that preserves content meaning
  const cleaned = raw
    // Convert headers to plain text but keep the content
    .replace(/^#{1,6}\s+(.+)$/gm, "$1")
    // Convert lists to plain text but keep the content
    .replace(/^\s*[-*+]\s+(.+)$/gm, "$1")
    // Convert numbered lists
    .replace(/^\s*\d+\.\s+(.+)$/gm, "$1")
    // Remove bold/italic but keep text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/_(.+?)_/g, "$1")
    // Remove links but keep text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    // Convert code blocks to text
    .replace(/```[\s\S]*?```/g, (block) => {
      return block.replace(/```\w*\n?|\n?```/g, "").replace(/\n/g, " ");
    })
    // Remove inline code backticks but keep content
    .replace(/`([^`]+)`/g, "$1")
    // Clean up whitespace
    .replace(/\n\s*\n/g, "\n")
    .replace(/\s+/g, " ")
    .trim();

  return {
    mimeType: "text/markdown",
    segments: [{ text: cleaned }],
  };
}

async function parseHtml(filePath: string): Promise<ParsedDocument> {
  const raw = await readFile(filePath, "utf8");
  const root = parse(raw);
  const text = root.text || "";
  const cleaned = text.replace(/\s+/g, " ").trim();
  return {
    mimeType: "text/html",
    segments: [{ text: cleaned }],
  };
}

async function parsePdf(filePath: string): Promise<ParsedDocument> {
  console.log("PDF parsing requested for:", filePath);

  // For now, return a simple placeholder for PDF files
  // TODO: Implement proper PDF parsing when Node.js environment is stable
  try {
    const buffer = await readFile(filePath);
    const text = `PDF Document: ${path.basename(filePath)} (${
      buffer.length
    } bytes)
    
This is a PDF file that has been uploaded. PDF parsing is temporarily disabled 
due to compatibility issues. The file has been stored and you can still upload 
and reference it, but text extraction is not yet available.

To enable PDF parsing, please:
1. Upgrade to Node.js 20+
2. Or use a different PDF parsing library
3. Or implement server-side PDF processing`;

    return {
      mimeType: "application/pdf",
      segments: [{ text: text.trim(), page: 1 }],
      pageCount: 1,
    };
  } catch (error) {
    console.error("Error reading PDF file:", error);
    return {
      mimeType: "application/pdf",
      segments: [
        { text: `Error reading PDF file: ${path.basename(filePath)}` },
      ],
      pageCount: 1,
    };
  }
}
