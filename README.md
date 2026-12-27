# NeuroShelf

> Your personal AI knowledge base. Upload documents, index them, and chat with them. Every answer comes with citations to the source file, page, and chunk.

NeuroShelf is a full-stack document intelligence app. A Spring Boot backend parses and indexes your documents into PostgreSQL with pgvector, uses Google Gemini for embeddings and answers, and secures every user's data with JWT authentication. A React frontend provides the chat interface, document management, and search.

---

## Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [How It Works](#how-it-works)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Configuration Reference](#configuration-reference)
- [API Reference](#api-reference)
- [Security](#security)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

---

## Features

**Document management**
- Upload one or many files (PDF, TXT, DOCX, CSV, MD)
- Automatic parsing: page-aware for PDFs, Apache Tika for other formats
- Document status tracking: `UPLOADING` → `PROCESSING` → `INDEXED` (or `FAILED`)
- List, inspect, and delete documents, including their vectors

**Retrieval and chat**
- Token-aware chunking with configurable size and minimum length
- Semantic search with Gemini embeddings and pgvector cosine distance
- Scope a question to one document, or search all of your documents
- Answers grounded in retrieved chunks, with citations (file name, page, chunk index, similarity score)
- Conversation memory, so follow-up questions keep context

**Security**
- JWT authentication with BCrypt password hashing
- Stateless sessions, with every request checked against its token
- Per-user isolation: every chunk is tagged with its owner, and searches are filtered to the logged-in user

**Developer experience**
- Interactive API docs through Swagger UI (springdoc)
- Global exception handling with consistent JSON responses
- Typed configuration through `@ConfigurationProperties`

---

## Architecture

```
┌──────────────────┐        HTTP / JSON         ┌────────────────────────────┐
│  React Frontend  │ ─────────────────────────▶ │   Spring Boot Backend      │
│  (Vite + Tailwind│  Authorization: Bearer JWT │                            │
│   + Axios)       │ ◀───────────────────────── │  Controllers → Services    │
└──────────────────┘                            │        │                   │
                                                │        ├── JWT filter      │
                                                │        ├── Spring AI       │
                                                │        │   (Gemini)        │
                                                │        ▼                   │
                                                │  PostgreSQL 16             │
                                                │  ├── users                 │
                                                │  ├── document_metadata     │
                                                │  ├── chat_message          │
                                                │  └── db_vector_store       │
                                                │     (pgvector)             │
                                                └────────────────────────────┘
```

---

## How It Works

### 1. Ingestion

```
Upload file
   │
   ▼
Save metadata (status: UPLOADING)
   │
   ▼
Parse (PDF page reader or Tika)
   │
   ▼
Split into token-sized chunks (TokenTextSplitter)
   │
   ▼
Tag each chunk: documentId, userId, fileName, chunkIndex, pageNumber
   │
   ▼
Embed with Gemini and store in pgvector (status: INDEXED)
```

### 2. Question answering

```
User question
   │
   ▼
Embed the question (same Gemini model)
   │
   ▼
Similarity search, filtered by userId (and documentId if given)
   │
   ▼
Build prompt: system instructions + retrieved context + question
   │
   ▼
Gemini generates the answer
   │
   ▼
Return answer + citations
```

A few design points:
- **Chunks carry their owner.** The `userId` filter is applied inside the vector search, so one user's question can never retrieve another user's text.
- **Vectors and metadata live in one database.** pgvector stores both, so you can inspect and join them with normal SQL.
- **Failures are recorded.** If parsing or indexing fails, the document is marked `FAILED` with the error message.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend language | Java 17 |
| Framework | Spring Boot 4 |
| Security | Spring Security, JWT |
| Persistence | Spring Data JPA, Hibernate |
| AI integration | Spring AI, Google Gemini (chat and embeddings) |
| Vector store | PostgreSQL 16 with pgvector |
| Document parsing | Spring AI PDF reader, Apache Tika |
| API docs | springdoc OpenAPI, Swagger UI |
| Frontend | React, Vite, Tailwind CSS v4, Axios |
| Build tools | Maven, npm |

---

## Project Structure

This is a monorepo with two projects:

```
NeuroShelf/
├── .gitignore
├── README.md
├── neuroshelf-backend/
│   ├── .gitignore
│   └── neuroshelf/                   # Spring Boot project (pom.xml lives here)
│       ├── docker-compose.yaml       # PostgreSQL with pgvector
│       ├── init.sql
│       ├── pom.xml
│       ├── run.sh
│       ├── src/
│       │   ├── main/java/io/github/sparshbatta/neuroshelf/
│       │   │   ├── component/        # JWT authentication filter
│       │   │   ├── config/           # Security, CORS, OpenAPI, app properties
│       │   │   ├── controller/       # REST endpoints
│       │   │   ├── dto/              # Request and response objects
│       │   │   ├── entity/           # JPA entities
│       │   │   ├── exception/        # Custom exceptions and global handler
│       │   │   ├── repository/       # Spring Data repositories
│       │   │   └── service/          # Business logic, RAG, JWT, ingestion
│       │   └── main/resources/
│       │       └── application.yml
│       └── secrets/                  # local secrets (git-ignored)
└── neuroshelf-frontend/
    ├── .env.example
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── components/               # Chat, sidebar, upload, search, citations
        ├── services/                 # API clients
        ├── store/                    # Client state
        └── App.jsx
```

---

## Prerequisites

- **Java 17** or later
- **Maven**, or use the included `./mvnw` wrapper
- **Docker**, to run PostgreSQL with pgvector (or a local PostgreSQL 16 install with the `vector` extension)
- **Node.js LTS** and npm
- A **Google Gemini API key** from [Google AI Studio](https://aistudio.google.com)

---

## Quick Start

### 1. Start PostgreSQL with pgvector

Using Docker from the backend folder:

```bash
cd neuroshelf-backend/neuroshelf
docker compose up -d
```

Or enable the extension in an existing database:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

### 2. Configure the backend

Create `neuroshelf-backend/neuroshelf/.env`. This file is git-ignored, so it stays on your machine:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=neuroshelf_db
DB_USER=postgres
DB_PASSWORD=your_db_password
GEMINI_API_KEY=your_gemini_api_key
JWT_SECRET=use_a_long_random_string_of_at_least_32_characters
```

Load the variables before running. In IntelliJ, use the EnvFile plugin or add the variables to the run configuration.

### 3. Run the backend

```bash
cd neuroshelf-backend/neuroshelf
./mvnw spring-boot:run
```

The API starts at `http://localhost:8090`.

Open the interactive docs at `http://localhost:8090/swagger-ui/index.html`.

### 4. Run the frontend

```bash
cd neuroshelf-frontend
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_BASE_URL=http://localhost:8090` in `.env`. Open the URL shown in the terminal, usually `http://localhost:5173`.

### 5. First use

1. Register or log in through the UI.
2. Upload a PDF or text document, and wait for its status to become `INDEXED`.
3. Ask a question in the chat. Citations appear with each answer.

---

## Configuration Reference

Settings live under `app:` in `application.yml`:

| Property | Default | Description |
|---|---|---|
| `app.rag.chunk-size` | `700` | Target chunk size, in tokens |
| `app.rag.min-chunk-size-chars` | `350` | Minimum characters before a chunk can end at a sentence boundary |
| `app.rag.min-chunk-length-to-embed` | `5` | Chunks shorter than this are discarded |
| `app.rag.max-num-chunks` | `10000` | Upper limit on chunks per document |
| `app.rag.top-k` | `5` | Number of chunks retrieved per question |
| `app.rag.similarity-threshold` | `0.0` | Minimum similarity score to keep a chunk (`0.0` disables the cutoff) |
| `app.cors.allowed-origins` | `"*"` | Allowed frontend origins. Set to your exact origin in production |
| `app.cors.allowed-methods` | `GET,POST,PUT,DELETE,OPTIONS` | Allowed HTTP methods |
| `app.cors.allowed-headers` | `"*"` | Allowed request headers |

Secrets are never hard-coded. The YAML reads them from environment variables, such as `${DB_PASSWORD}` and `${GEMINI_API_KEY}`.

---

## API Reference

All responses use this wrapper:

```json
{
  "success": true,
  "message": "Documents uploaded and indexed successfully",
  "data": {},
  "timestamp": "2026-12-27T10:00:00"
}
```

Protected endpoints require the header `Authorization: Bearer <token>`.

### Authentication

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/auth/login` | No | Log in and receive a JWT |

### Documents

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/documents/upload` | Yes | Upload and index one document (`multipart/form-data`, field `file`) |
| POST | `/api/v1/documents/upload-multiple` | Yes | Upload and index several documents (field `files`) |
| GET | `/api/v1/documents` | Yes | List your documents and their status |
| GET | `/api/v1/documents/{id}` | Yes | Get one document's metadata |
| DELETE | `/api/v1/documents/{id}` | Yes | Delete a document and its vector chunks |

### Chat

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/chats/query` | Yes | Ask a question over your documents |

Example request body:

```json
{
  "question": "What are the main caching patterns in Redis?",
  "documentId": null,
  "topK": 5,
  "minSimilarity": 0.0,
  "conversationId": null
}
```

Set `documentId` to limit the search to one document, or leave it `null` to search all of your documents.

---

## Security

- **Passwords** are hashed with BCrypt. Plain-text passwords are never stored.
- **Authentication** uses signed JWTs. Each request is checked by the `JwtAuthenticationFilter` before it reaches a controller.
- **Sessions are stateless.** The server stores no session, so each request must carry its token.
- **User isolation** is enforced at search time. The user's ID is taken from the authenticated token, not from the request body.
- **Secrets stay out of Git.** `.env` and `secrets/` are git-ignored.

Before deploying:
- Replace `allowed-origins: "*"` with your frontend's exact origin.
- Use a long, random `JWT_SECRET`, and never reuse it between environments.
- Rotate any key that was ever committed, even if it was later deleted. Git keeps it in history.
- Turn off Swagger UI in production with `springdoc.swagger-ui.enabled=false`.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `Unable to start web server` on startup | A bean or entity failed to build | Read the first `Caused by:` line in the console |
| `Bad credentials` on login | Wrong username or password, or password stored without BCrypt | Register again through an endpoint that encodes the password |
| `expected 768 dimensions, not 3072` | The embedding size doesn't match the vector column | Drop `db_vector_store` and re-index with the matching dimension |
| Search returns no results | `userId` or `documentId` filter type doesn't match the stored metadata | Store and filter both as strings, then re-index |
| Swagger page is blank | The JWT filter stopped the request | Ensure the filter always calls `filterChain.doFilter` |
| `user_id` cannot be null | The document was saved without an owner | Set the user on `DocMeta` before saving |
| `LazyInitializationException` | A lazy collection was read outside a session, often in `toString()` | Remove `@Data` from entities and exclude collections from `toString` |

---

## Roadmap

- Streaming answers in the chat interface
- Conversation history with memory across turns
- Clause, concept, and fact search with highlighted snippets
- Docker Compose for the full stack
- Automatic refresh tokens
- Similarity-threshold tuning per document type

---

## Contributing

1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/your-feature`.
3. Commit your changes with a clear message.
4. Open a pull request describing what changed and why.

---

## License

This project does not yet include a license.

---

## Author

**Sparsh Batta**
GitHub: [@Sparshbatta](https://github.com/Sparshbatta)