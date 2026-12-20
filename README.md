# PYQ Resource Hub

A minimalist web application for students to upload, search, filter, and view Previous Year Question (PYQ) papers in one place.

**Live Demo:** [pyq-resource-hub.vercel.app](https://pyq-resource-hub.vercel.app)

---

## Features

- **Upload PDFs:** Upload question papers along with subject and semester details.
- **Instant Filtering & Search:** Filter papers by subject or search by subject and semester.
- **One-Click Viewing:** Open PDF files directly in the browser via Appwrite Storage links.
- **Separated Storage & Metadata:** Keeps heavy binary PDF files and lightweight JSON metadata separate for fast querying.

---

## Tech Stack

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS
- **Backend-as-a-Service:** Appwrite Cloud (Storage & Databases)
- **Deployment:** Vercel (auto-deployed via GitHub)

---

## Architecture & Data Flow

1. **Client UI (`src/app/page.tsx`):** A Client Component (`'use client'`) that handles form uploads, search, filters, and renders paper cards using React hooks (`useState`, `useEffect`).
2. **Backend Bridge (`src/lib/appwrite.ts`):** Initializes the Appwrite SDK `Client`, `Databases`, and `Storage` instances in one place using environment variables.
3. **Upload Flow:**
   - The PDF file is uploaded to **Appwrite Storage** via `storage.createFile()`, which returns a unique `$id`.
   - That `$id` is saved as `fileId` in the **Appwrite Database** along with `subject` and `semester`.
4. **Fetch & View Flow:**
   - `databases.listDocuments()` loads the metadata to display the cards.
   - Clicking **View PDF** uses `storage.getFileView(fileId)` to open the linked PDF.

---

## Project Structure

```text
src/
├── app/
│   ├── favicon.ico
│   ├── globals.css
│   ├── layout.tsx      # Shared HTML shell, fonts & metadata
│   └── page.tsx        # Main UI & Appwrite client logic
└── lib/
    └── appwrite.ts     # Appwrite SDK configuration
