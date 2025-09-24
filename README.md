# 🚀 Induced RAG Chat

A powerful Retrieval-Augmented Generation (RAG) chat application built with Next.js, TypeScript, Prisma, and OpenAI. Upload documents and ask grounded questions with precise source citations.

## ✨ Features

- **Multi-format Support**: Upload HTML, Markdown, and PDF files (up to 3 files)
- **Intelligent Chunking**: Smart document parsing and text chunking for optimal retrieval
- **Vector Search**: Semantic similarity search using OpenAI embeddings
- **Source Citations**: Every answer includes clickable citations to exact source content
- **Beautiful UI**: Modern, responsive interface with smooth animations
- **Database Persistence**: Chat history, files, and citations stored in PostgreSQL
- **Real-time Processing**: Live file upload progress and question answering

## 🛠️ Tech Stack

- **Frontend**: Next.js 15, TypeScript, shadcn/ui, Tailwind CSS, Radix UI
- **Backend**: Next.js API Routes, Prisma ORM
- **Database**: PostgreSQL with vector embeddings
- **AI**: OpenAI GPT-4o-mini and text-embedding-3-small
- **File Processing**: PDF parsing, HTML/Markdown text extraction
- **Icons**: Lucide React

## 📋 Prerequisites

- Node.js 18+
- PostgreSQL database
- OpenAI API key

## 🚀 Quick Start

### 1. Clone and Install

```bash
git clone <your-repo>
cd induced
npm install
```

### 2. Environment Setup

Copy the example environment file and configure:

```bash
cp env.example .env
```

Edit `.env` with your credentials:

```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/induced_rag?schema=public"

# OpenAI API
OPENAI_API_KEY="sk-your-openai-api-key"
```

### 3. Database Setup

Initialize and migrate the database:

```bash
# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev --name init

# Optional: View database in Prisma Studio
npx prisma studio
```

### 4. Create Storage Directory

```bash
mkdir -p storage/uploads
```

### 5. Start Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to start using the application!

## 📖 Usage Guide

### Uploading Files

1. Click or drag files into the upload area
2. Supported formats: `.html`, `.htm`, `.md`, `.markdown`, `.pdf`
3. Maximum 3 files per upload
4. Click "🚀 Process Files" to parse and chunk documents

### Asking Questions

1. Type your question in the text area
2. Questions should be specific to your uploaded documents
3. Click "💬 Get Answer" to get AI-powered responses
4. Click citation buttons to view exact source content

### Viewing Citations

- Citation buttons (📄 Source 1, 📄 Source 2, etc.) open detailed views
- See the exact text chunk that supported the answer
- View file metadata and context information

## 🏗️ Architecture

### Database Schema

- **Chat**: Conversation containers
- **Message**: User questions and AI responses
- **File**: Uploaded document metadata
- **Chunk**: Text segments with embeddings
- **Citation**: Links between messages and source chunks

### API Endpoints

- `POST /api/chat` - Create new chat
- `GET /api/chats/[chatId]` - Get chat with messages
- `POST /api/chats/[chatId]/files` - Upload and process files
- `POST /api/chats/[chatId]/ask` - Ask questions
- `GET /api/chunks/[chunkId]` - Get chunk details for citations

### Document Processing Pipeline

1. **Upload**: Files received via multipart form data
2. **Parse**: Extract text using format-specific parsers
3. **Chunk**: Split text into overlapping segments (800 chars, 200 overlap)
4. **Embed**: Generate vector embeddings using OpenAI
5. **Store**: Save chunks and embeddings to database

### RAG Retrieval Flow

1. **Query Embedding**: Convert user question to vector
2. **Similarity Search**: Find most relevant chunks using cosine similarity
3. **Context Assembly**: Combine top chunks into context
4. **AI Generation**: Generate answer using GPT-4o-mini with strict source citation
5. **Citation Linking**: Track which chunks were used in the response

## 🔧 Configuration

### Environment Variables

| Variable         | Description                                   | Required |
| ---------------- | --------------------------------------------- | -------- |
| `DATABASE_URL`   | PostgreSQL connection string                  | Yes      |
| `OPENAI_API_KEY` | OpenAI API key for embeddings and completions | Yes      |
| `NODE_ENV`       | Environment (development/production)          | No       |

### Chunking Parameters

Configured in `src/lib/ingest.ts`:

```typescript
const CHUNK_SIZE = 800; // Characters per chunk
const CHUNK_OVERLAP = 200; // Overlap between chunks
```

### Model Configuration

AI models in `src/lib/embeddings.ts` and `src/lib/answer.ts`:

- **Embeddings**: `text-embedding-3-small` (1536 dimensions)
- **Generation**: `gpt-4o-mini` (temperature: 0.1, max tokens: 1000)

## 🧪 Development

### Database Management

```bash
# Reset database
npx prisma migrate reset

# Deploy migrations to production
npx prisma migrate deploy

# View data
npx prisma studio
```

### File Storage

Files are stored in `storage/uploads/` with timestamped names. In production, consider using cloud storage (AWS S3, etc.).

### Adding File Types

To support new file formats:

1. Add MIME type to `allowedTypes` in `/api/chats/[chatId]/files/route.ts`
2. Add parser in `src/lib/parse.ts`
3. Update file extension validation

## 🚨 Common Issues

### Database Connection

- Ensure PostgreSQL is running
- Check DATABASE_URL format
- Verify database exists and is accessible

### OpenAI Errors

- Verify OPENAI_API_KEY is valid
- Check API rate limits and billing
- Ensure model names are correct

### File Upload Issues

- Check file size limits (default: no limit set)
- Verify MIME type detection
- Ensure storage directory is writable

### Memory Issues

- Large PDFs may require increased Node.js memory
- Consider chunking strategy for very long documents
- Monitor embedding API usage

## 📝 License

This project is licensed under the MIT License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit changes
4. Push to the branch
5. Create a Pull Request

## 🆘 Support

For issues and questions:

1. Check the troubleshooting section above
2. Review API endpoint documentation
3. Check database schema and migrations
4. Verify environment variable configuration
