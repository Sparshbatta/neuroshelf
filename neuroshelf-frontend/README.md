# NeuroShelf Frontend

The web interface for NeuroShelf, a personal AI knowledge base for document intelligence. It connects to the NeuroShelf Spring Boot backend to upload documents, chat with them, and search their contents.

## Tech Stack

- React 18 with Vite
- Tailwind CSS v4 (`@tailwindcss/vite`)
- Axios for API calls
- React Markdown (`react-markdown` + `remark-gfm`)
- Lucide React Icons

## Setup and Run in VS Code

1. Install Node.js (LTS) from https://nodejs.org and verify with `node -v`.
2. Open the project folder in VS Code (**File → Open Folder**).
3. Open the integrated terminal (**Ctrl+`** on Windows/Linux, **Cmd+`** on Mac).
4. Install dependencies:
   ```bash
   npm install
   ```
5. Verify `.env` exists in the project root with:
   ```env
   VITE_API_BASE_URL=http://localhost:8090
   ```
6. Start the Spring Boot backend on port `8090` first.
7. Start the frontend:
   ```bash
   npm run dev
   ```
8. Open `http://localhost:5173` in your browser.
