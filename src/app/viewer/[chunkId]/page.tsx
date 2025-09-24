"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, FileText, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Markdown } from "@/components/ui/markdown";

interface ChunkData {
  id: string;
  content: string;
  page?: number;
  startChar?: number;
  endChar?: number;
  file: {
    id: string;
    filename: string;
    mimeType: string;
    pageCount?: number;
  };
}

export default function ChunkViewer() {
  const params = useParams();
  const router = useRouter();
  const chunkId = params.chunkId as string;

  const [chunk, setChunk] = useState<ChunkData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!chunkId) return;

    const fetchChunk = async () => {
      try {
        const response = await fetch(`/api/chunks/${chunkId}`);
        if (!response.ok) {
          throw new Error(`Failed to fetch chunk: ${response.statusText}`);
        }
        const data = await response.json();
        setChunk(data.chunk);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load chunk");
      } finally {
        setLoading(false);
      }
    };

    fetchChunk();
  }, [chunkId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Loading source content...</p>
        </div>
      </div>
    );
  }

  if (error || !chunk) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <Card className="max-w-md w-full">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              <CardTitle>Content Not Found</CardTitle>
            </div>
            <CardDescription>
              {error || "The requested source content could not be found."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.back()} className="w-full">
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const formatMimeType = (mimeType: string) => {
    switch (mimeType) {
      case "application/pdf":
        return "PDF Document";
      case "text/html":
        return "HTML Document";
      case "text/markdown":
        return "Markdown Document";
      default:
        return "Document";
    }
  };

  return (
    <div className="min-h-screen">
      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Chat
          </Button>

          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            📄 Source Content
          </h1>
          <p className="text-muted-foreground">
            Viewing the original source content that was cited in the answer.
          </p>
        </div>

        {/* File Information */}
        <Card className="mb-6 border-blue-200 shadow-sm">
          <CardHeader>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
                <FileText className="text-white h-6 w-6" />
              </div>
              <div className="flex-1">
                <CardTitle className="text-gray-800 mb-2">
                  {chunk.file.filename}
                </CardTitle>
                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                  <span>{formatMimeType(chunk.file.mimeType)}</span>
                  {chunk.page && <span>Page {chunk.page}</span>}
                  {chunk.file.pageCount && (
                    <span>Total Pages: {chunk.file.pageCount}</span>
                  )}
                  {chunk.startChar && chunk.endChar && (
                    <span>
                      Characters {chunk.startChar}-{chunk.endChar}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Content */}
        <Card className="border-green-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-gray-800 flex items-center gap-2">
              📖 Content
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-muted rounded-lg p-6 border-l-4 border-primary">
              {chunk.file.mimeType === "text/markdown" ? (
                <Markdown content={chunk.content} className="prose-sm" />
              ) : (
                <p className="text-gray-800 whitespace-pre-wrap leading-relaxed">
                  {chunk.content}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Metadata */}
        <Card className="mt-6 border-purple-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-gray-800">📊 Metadata</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="font-medium text-gray-700 mb-1">Chunk ID:</p>
                <code className="text-sm text-muted-foreground bg-muted px-2 py-1 rounded">
                  {chunk.id}
                </code>
              </div>
              <div>
                <p className="font-medium text-gray-700 mb-1">File ID:</p>
                <code className="text-sm text-muted-foreground bg-muted px-2 py-1 rounded">
                  {chunk.file.id}
                </code>
              </div>
              <div>
                <p className="font-medium text-gray-700 mb-1">
                  Content Length:
                </p>
                <span className="text-muted-foreground">
                  {chunk.content.length} characters
                </span>
              </div>
              <div>
                <p className="font-medium text-gray-700 mb-1">Source Type:</p>
                <span className="text-muted-foreground">
                  {formatMimeType(chunk.file.mimeType)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
