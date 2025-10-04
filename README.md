# MERN Appointment Parser (OCR → Entities → Normalization)

A full-stack MERN application (MongoDB + React + Node) using Next.js App Router API routes for the backend. It parses text or image inputs into structured appointment JSON, normalizes to Asia/Kolkata timezone, and stores appointments in MongoDB.

## Features
- Step 1: OCR/Text Extraction (Tesseract.js for images; direct for typed text)
- Step 2: Entity Extraction (department, date phrase, time phrase; regex-based)
- Step 3: Normalization to Asia/Kolkata (chrono-node + luxon)
- Guardrails: returns `{"status":"needs_clarification","message":"Ambiguous date/time or department"}` if insufficient info
- Step 4: Final Appointment JSON and optional persistence to MongoDB
- Frontend built with React and shadcn/ui; client data with SWR

## Prerequisites
- Node.js 18+
- A MongoDB instance (local or Atlas)

## Environment Variables
Create a `.env.local` file in the project root (for local VS Code runs):

\`\`\`
MONGODB_URI=mongodb+srv://USER:PASS@HOST/your-db?retryWrites=true&w=majority
MONGODB_DB=appointments_db
\`\`\`

In v0/Cloud: set the same environment variables in Project Settings → Environment Variables.

## Install & Run (VS Code)
1. Open this folder in VS Code.
2. Terminal → `npm install`
3. Ensure `.env.local` is configured (see above).
4. Run the dev server: `npm run dev`
5. Visit http://localhost:3000 and test the parser with either text or an image.

## API Endpoints
- POST `/api/parse` — multipart form with `text` and/or `image` for the pipeline; returns raw/entities/normalized/final
- GET `/api/appointments` — list last 25 saved appointments
- POST `/api/appointments` — save an appointment payload `{ raw_text, entities, normalized, appointment }`

## Notes
- If OCR is slow/heavy on your machine, ensure Node has sufficient memory and CPU. For production, consider a dedicated OCR service or worker.
- Departments are matched with simple patterns; adjust `lib/pipeline/entities.js` for your domain.
