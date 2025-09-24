import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    console.log("=== Test Upload Endpoint ===");

    // Parse form data
    const formData = await request.formData();
    const files = formData.getAll("files") as File[];

    console.log(`Files received: ${files.length}`);

    if (!files.length) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 });
    }

    // Process each file
    const results = [];
    for (const file of files) {
      console.log(
        `Processing file: ${file.name}, type: ${file.type}, size: ${file.size}`
      );

      try {
        const buffer = Buffer.from(await file.arrayBuffer());
        console.log(`Buffer size: ${buffer.length}`);

        // Simple text extraction for testing
        let text = "";
        if (file.name.endsWith(".md") || file.name.endsWith(".txt")) {
          text = buffer.toString("utf8");
        } else if (file.name.endsWith(".html")) {
          text = buffer
            .toString("utf8")
            .replace(/<[^>]*>/g, " ")
            .replace(/\s+/g, " ")
            .trim();
        } else {
          text = `File uploaded: ${file.name} (${file.type})`;
        }

        results.push({
          name: file.name,
          type: file.type,
          size: file.size,
          textLength: text.length,
          preview: text.slice(0, 100) + "...",
        });
      } catch (fileError) {
        console.error(`Error processing file ${file.name}:`, fileError);
        results.push({
          name: file.name,
          error:
            fileError instanceof Error ? fileError.message : "Unknown error",
        });
      }
    }

    console.log("=== Processing Complete ===");
    return NextResponse.json({
      success: true,
      files: results,
      message: "Files processed successfully",
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
