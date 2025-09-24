import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ingestFile } from "@/lib/ingest";

interface Params {
  params: {
    chatId: string;
  };
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { chatId } = await params;

    // Verify chat exists
    const chat = await prisma.chat.findUnique({
      where: { id: chatId },
    });

    if (!chat) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    }

    // Parse form data
    const formData = await request.formData();
    const files = formData.getAll("files") as File[];

    if (!files.length) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 });
    }

    if (files.length > 3) {
      return NextResponse.json(
        { error: "Maximum 3 files allowed" },
        { status: 400 }
      );
    }

    // Validate file types
    const allowedTypes = [
      "text/html",
      "text/markdown",
      "application/pdf",
      "text/plain",
    ];
    const allowedExtensions = [".html", ".htm", ".md", ".markdown", ".pdf"];

    for (const file of files) {
      const fileName = file.name.toLowerCase();
      const hasValidExtension = allowedExtensions.some((ext) =>
        fileName.endsWith(ext)
      );
      const hasValidType =
        allowedTypes.includes(file.type) || hasValidExtension;

      if (!hasValidType) {
        return NextResponse.json(
          { error: `Unsupported file type: ${file.name}` },
          { status: 400 }
        );
      }
    }

    // Process files
    const processedFiles = [];
    for (const file of files) {
      try {
        const buffer = Buffer.from(await file.arrayBuffer());
        const fileRecord = await ingestFile({
          chatId,
          originalName: file.name,
          mimeType: file.type || "application/octet-stream",
          buffer,
        });
        processedFiles.push(fileRecord);
      } catch (error) {
        console.error(`Error processing file ${file.name}:`, error);
        return NextResponse.json(
          { error: `Failed to process file: ${file.name}` },
          { status: 500 }
        );
      }
    }

    // Create a system message about the uploaded files
    const fileNames = processedFiles.map((f) => f.filename).join(", ");
    const message = await prisma.message.create({
      data: {
        chatId,
        role: "system",
        content: `✅ Successfully uploaded and processed ${processedFiles.length} file(s): ${fileNames}. You can now ask questions about the content.`,
      },
    });

    return NextResponse.json({
      message,
      files: processedFiles.map((f) => ({
        id: f.id,
        filename: f.filename,
        mimeType: f.mimeType,
        chunkCount: f.chunks.length,
      })),
    });
  } catch (error) {
    console.error("File upload error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
