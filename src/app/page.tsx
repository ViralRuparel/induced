"use client";

import { useCallback, useEffect, useState } from "react";
import { Upload, MessageCircle, Bot, User, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { FileUpload } from "@/components/ui/file-upload";
import { Markdown } from "@/components/ui/markdown";
import { useToast } from "@/hooks/use-toast";

interface ChatMessage {
  id: string;
  role: "system" | "user" | "assistant";
  content: string;
  citations?: Array<{
    id: string;
    chunkId: string;
    index: number;
  }>;
}

export default function Home() {
  const [chatId, setChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [uploading, setUploading] = useState(false);
  const [answering, setAnswering] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const { toast } = useToast();

  const loadChat = useCallback(async () => {
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "New chat" }),
      });
      if (!res.ok) {
        toast({
          title: "Error",
          description: "Failed to create chat",
          variant: "destructive",
        });
        return;
      }
      const data = await res.json();
      setChatId(data.chat.id);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create chat",
        variant: "destructive",
      });
    }
  }, [toast]);

  useEffect(() => {
    loadChat();
  }, [loadChat]);

  const handleUpload = async () => {
    if (!chatId) {
      toast({
        title: "Please wait",
        description: "Creating chat, please wait",
      });
      return;
    }
    if (!files.length) {
      toast({
        title: "No files",
        description: "Add files before processing",
      });
      return;
    }

    const formData = new FormData();
    files.forEach((file) => {
      formData.append("files", file);
    });

    setUploading(true);
    try {
      const res = await fetch(`/api/chats/${chatId}/files`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json();
      setMessages((prev) => [...prev, data.message]);
      setFiles([]);
      toast({
        title: "Success",
        description: "Files uploaded successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Upload failed",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const askQuestion = async () => {
    if (!chatId || !question.trim()) {
      return;
    }
    setAnswering(true);
    try {
      const res = await fetch(`/api/chats/${chatId}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      if (!res.ok) throw new Error("Failed to get answer");
      const data = await res.json();
      setMessages((prev) => [...prev, ...data.messages]);
      setQuestion("");
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Inference error",
        variant: "destructive",
      });
    } finally {
      setAnswering(false);
    }
  };

  return (
    <div className="min-h-screen">
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-16 animate-fade-in-up">
        {/* Header */}
        <header className="text-center mb-8">
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            ✨ Induced Chat
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Upload up to three HTML, Markdown, or PDF files and ask grounded
            questions. Get intelligent answers with precise source citations.
          </p>
        </header>

        {/* File Upload Section */}
        <Card className="border-blue-200 bg-white/80 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
                1
              </div>
              <CardTitle className="text-gray-800">Upload Files</CardTitle>
            </div>
            <CardDescription>
              Supported formats: HTML, Markdown, PDF. Upload up to 3 files for
              intelligent analysis.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <FileUpload
              files={files}
              onFilesChange={setFiles}
              maxFiles={3}
              disabled={uploading}
            />
            <Button
              onClick={handleUpload}
              disabled={uploading || !files.length || !chatId}
              size="lg"
              className="w-full h-12"
            >
              {uploading ? (
                <>
                  <Upload className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  🚀 Process Files
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Question Section */}
        <Card className="border-purple-200 bg-white/80 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold">
                2
              </div>
              <CardTitle className="text-gray-800">Ask Questions</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="question">Your Question</Label>
              <Textarea
                id="question"
                placeholder="Ask something specific about your uploaded documents..."
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                disabled={!chatId}
                rows={4}
                className="resize-none"
              />
            </div>
            <Button
              onClick={askQuestion}
              disabled={answering || !question.trim() || !chatId}
              size="lg"
              className="w-full h-12"
            >
              {answering ? (
                <>
                  <MessageCircle className="mr-2 h-4 w-4 animate-pulse" />
                  Getting Answer...
                </>
              ) : (
                <>
                  <MessageCircle className="mr-2 h-4 w-4" />
                  💬 Get Answer
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Conversation Section */}
        <Card className="border-green-200 bg-white/80 backdrop-blur-sm shadow-lg">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-r from-green-500 to-teal-500 flex items-center justify-center text-white font-bold">
                💬
              </div>
              <CardTitle className="text-gray-800">Conversation</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {!chatId ? (
              <div className="space-y-4">
                <div className="animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
              </div>
            ) : messages.length === 0 ? (
              <div className="text-center py-12">
                <Bot className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                <p className="text-lg text-muted-foreground">
                  No messages yet. Upload some files and start asking questions!
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {messages.map((message) => (
                  <div key={message.id} className="flex flex-col gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${
                          message.role === "user"
                            ? "bg-gradient-to-r from-blue-500 to-purple-500"
                            : "bg-gradient-to-r from-green-500 to-teal-500"
                        }`}
                      >
                        {message.role === "user" ? (
                          <User className="h-4 w-4" />
                        ) : (
                          <Bot className="h-4 w-4" />
                        )}
                      </div>
                      <span className="font-semibold text-gray-700 capitalize">
                        {message.role === "user" ? "You" : "Assistant"}
                      </span>
                    </div>
                    <div className="ml-11">
                      {message.role === "assistant" ? (
                        <Markdown content={message.content} />
                      ) : (
                        <div className="text-gray-800 whitespace-pre-wrap leading-relaxed">
                          {message.content}
                        </div>
                      )}
                    </div>
                    {message.citations?.length ? (
                      <div className="ml-11 flex flex-wrap gap-2">
                        {message.citations.map((citation) => (
                          <Button
                            key={citation.id}
                            variant="outline"
                            size="sm"
                            asChild
                          >
                            <a
                              href={`/viewer/${citation.chunkId}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <FileText className="mr-1 h-3 w-3" />
                              Source {citation.index + 1}
                            </a>
                          </Button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
