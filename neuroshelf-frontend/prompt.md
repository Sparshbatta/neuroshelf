# NeuroShelf Frontend

The web interface for NeuroShelf, a personal AI knowledge base for document intelligence. It connects to the NeuroShelf Spring Boot backend to upload documents, chat with them, and search their contents.

## Tech Stack

- React with Vite
- Tailwind CSS v4
- Axios for API calls

## Prerequisites

- Node.js (LTS). Check with `node -v`
- VS Code
- The NeuroShelf Spring Boot backend, running on port 8090

## Setup and Run in VS Code

1. Install Node.js (LTS) from https://nodejs.org and verify with `node -v`.
2. Open the project folder in VS Code (**File → Open Folder**).
3. Open the integrated terminal (**Ctrl+`** on Windows/Linux, **Cmd+`** on Mac).
4. Install dependencies:
   ```bash
   npm install
   ```
5. Create a `.env` file in the project root with:
   ```env
   VITE_API_BASE_URL=http://localhost:8090
   ```
6. Start the backend first, so API calls work.
7. Start the frontend:
   ```bash
   npm run dev
   ```
8. Open the local URL shown in the terminal, usually `http://localhost:5173`.

## CORS

The backend allows cross-origin requests through the `app.cors` settings in `application.yml`. Make sure `allowed-origins` includes `http://localhost:5173`, or use `"*"` during development. Do not commit `.env` to Git.

## API Endpoints Used

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/documents/upload` | Upload one document |
| POST | `/api/v1/documents/upload-multiple` | Upload several documents |
| GET | `/api/v1/documents` | List documents and status |
| GET | `/api/v1/documents/{id}` | Get one document's metadata |
| DELETE | `/api/v1/documents/{id}` | Delete a document and its vectors |

Chat and search endpoints are placeholders in `src/services/` and will be connected once the backend routes are ready.

## Features

- Upload single or multiple files (PDF, TXT, DOCX, CSV, MD) with drag-and-drop
- Document sidebar with status badges (UPLOADING, PROCESSING, INDEXED, FAILED)
- Chat interface with Markdown rendering and streaming placeholder
- Prompt templates for quick actions
- Clause, concept, and fact search with citations
- Citation side panel with chunk text and metadata
- Light and dark themes
- Responsive layout with a mobile drawer

## Build for Production

```bash
npm run build
```

The output goes to `dist/`.