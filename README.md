# Kura

Kura is a private PDF reading workspace. Upload a document, ask questions in
plain language, and get answers grounded in its text with page citations.

Signed-out visitors and search crawlers see the public landing page and sample
demo at `/`. Signed-in visitors are sent directly to the authenticated PDF
workspace at `/workspace`.

## What it does

- Upload and organize up to five PDFs in your account.
- Extract and chunk PDF text, then create Google Gemini embeddings for semantic
  retrieval.
- Ask questions in a conversation grounded in relevant PDF excerpts. Answers
  cite the source pages.
- Keep separate chats and reopen saved conversations from chat history.
- Delete a PDF and its stored file and embeddings without deleting its chats.
  Deleting a chat removes that conversation and its messages.
- Limit each chat to 50 user messages and 50 Kura replies. Gemini responses are
  capped at 256 output tokens, and messages are limited to 10,000 characters.

PDF files are stored in Cloudflare R2. Document metadata, text chunks,
embeddings, conversations, and messages are stored in MongoDB.

## Tech stack

- Next.js App Router, React, and TypeScript
- Clerk for authentication
- MongoDB with Mongoose
- Google Gemini for embeddings and answer generation
- Cloudflare R2 for PDF object storage
- Tailwind CSS for styling

## Run locally

Requirements: Node.js 20.9 or later and npm.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env.local` file in the project root and configure the required
   variables below. Keep real credentials out of source control.

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000). Choose **Try Kura now**
   to enter the authenticated workspace, or **See the demo** to view the
   public sample.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Publishable key from your Clerk application |
| `CLERK_SECRET_KEY` | Yes | Secret key from your Clerk application |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `MONGODB_DB` | No | Database name; defaults to `kura` |
| `GEMINI_API_KEY` | Yes | Google AI API key for embeddings and chat |
| `R2_REGION` | Yes | Cloudflare R2 region |
| `R2_ENDPOINT` | Yes | Cloudflare R2 S3-compatible endpoint |
| `R2_ACCESS_KEY_ID` | Yes | R2 access key ID |
| `R2_SECRET_ACCESS_KEY` | Yes | R2 secret access key |
| `R2_BUCKET` | Yes | R2 bucket name |
| `MAX_FILE_SIZE` | Yes | Positive integer upload limit in bytes |
| `MAX_FILE_PAGES` | Yes | Positive integer PDF page limit |
| `MAX_FILE_CHARACTERS` | Yes | Positive integer extracted-text limit |

Set the three `MAX_FILE_*` values to the limits you want for your deployment.
The application requires them to be positive integers.

The sign-in flow supports email verification codes and Google sign-in. Enable
the desired authentication methods in your Clerk application.

## Project structure

```text
app/
  page.tsx                 Public landing page and demo
  workspace/               Authenticated PDF workspace route
  api/                     Authenticated document and chat endpoints
components/
  document-workspace.tsx   Workspace composition
  document-workspace/      PDF, chat, sidebar, and workspace state modules
  auth/                    Sign-in, sign-up, and redirect handling
controllers/               Document and chat business logic
lib/                       MongoDB connection and Mongoose models
utils/                     PDF processing, embeddings, Gemini, and R2 helpers
```

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```
