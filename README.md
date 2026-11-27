# 🩺 हक़ीम (Hakeem) — AI Medical Prescription Digitizer & Patient EHR
[![Next.js](https://img.shields.io/badge/Next.js-16.3-black?style=flat&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2-61dafb?style=flat&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178c6?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8?style=flat&logo=tailwindcss)](https://tailwindcss.com/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-0.45-C5F74F?style=flat&logo=drizzle)](https://orm.drizzle.team/)
[![Neon Database](https://img.shields.io/badge/Neon-Serverless_PostgreSQL-00e599?style=flat&logo=postgresql)](https://neon.tech/)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-Vision_AI-4285F4?style=flat&logo=google)](https://ai.google.dev/)
**हक़ीम (Hakeem)** is a modern clinical assistant and Electronic Health Record (EHR) system designed to digitize handwritten medical prescriptions, extract structured medicine dosages and clinical summaries via multimodal AI, and link them to patient records.
---
## 🌟 Key Features
- 📸 **Multi-Source Prescription Capture**:
  - Drag-and-drop or file browser upload.
  - Live camera snapshot directly from mobile/tablet devices (`capture="environment"`).
  - Direct clipboard paste (<kbd>Ctrl</kbd> + <kbd>V</kbd>) for instant processing.
- 🧠 **AI-Powered Clinical OCR & Extraction**:
  - Native Multimodal Vision processing powered by **Google Gemini Vision API**.
  - Client-side **Tesseract.js** fallback for offline text recognition.
  - Automatically extracts:
    - **Raw OCR & Corrected Transcript**
    - **Clinical AI Summary & Diagnosis**
    - **Structured Medicines List** (Brand/Generic Name, Dosage, Frequency, Duration)
    - **Doctor's Notes & Clinical Tags**
- 👤 **Patient-Centric Record Keeping**:
  - Attach digitized prescriptions directly to registered patients.
  - Complete longitudinal medical history and past prescription timelines.
  - Fast patient registration and profile management.
- 🔍 **Search & Filtering**:
  - Instant search across patients, phone numbers, prescribed medications, clinical summaries, and diagnosis tags.
- ⚡ **Resilient Cloud Architecture**:
  - Built on **Neon Serverless PostgreSQL** with dynamic connection handling and automatic cold-start retry mechanisms.
  - Type-safe data access using **Drizzle ORM**.
---
## 🛠️ Tech Stack
| Layer | Technologies |
|---|---|
| **Framework** | Next.js 16 (App Router, Turbopack, Server Actions) |
| **Frontend** | React 19, Tailwind CSS v4, Base UI / Shadcn UI, Lucide Icons |
| **Database** | Serverless PostgreSQL via [Neon](https://neon.tech) |
| **ORM** | Drizzle ORM (`drizzle-orm/neon-http`, `drizzle-kit`) |
| **Vision & AI** | Google Gemini Vision API (`@google/genai`), Tesseract.js |
| **Forms & Validation** | React Hook Form, Zod |
| **Notifications** | Sonner |
---
## 🚀 Getting Started
### Prerequisites
Ensure you have the following installed on your machine:
- [Node.js](https://nodejs.org/) (v20+ recommended)
- [npm](https://www.npmjs.com/) or [pnpm](https://pnpm.io/)
- A free account on [Neon](https://neon.tech) (PostgreSQL)
- A [Google AI Studio](https://aistudio.google.com/) Gemini API Key
### 1. Clone the Repository
```bash
git clone https://github.com/your-username/hakeem.git
cd hakeem
```
### 2. Install Dependencies
```bash
npm install
```
### 3. Environment Variables Configuration
Create a `.env.local` file in the project root:
```env
# Neon Serverless PostgreSQL Connection String (Direct HTTP endpoint recommended)
DATABASE_URL="postgresql://<username>:<password>@<ep-project-id>.us-east-2.aws.neon.tech/neondb?sslmode=require"
# Google Gemini API Key
GEMINI_API_KEY="your-gemini-api-key-here"
```
> **Note on Neon connection string**: For `@neondatabase/serverless` over HTTP, use the direct compute URL (without `-pooler`) and without `channel_binding=require`.
### 4. Push Database Schema
Push the Drizzle schema directly to your Neon database:
```bash
npx drizzle-kit push
```
### 5. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser to start using हक़ीम.
---
## 📂 Project Structure
```text
├── app/
│   ├── (dashboard)/
│   │   ├── dashboard/          # Analytics and recent uploads
│   │   ├── patients/           # Patient list, search, and details ([id])
│   │   ├── prescriptions/      # Prescription gallery, search, and view ([id])
│   │   └── upload/             # Prescription uploader & digitizer
│   ├── actions/                # Next.js Server Actions (patients, prescriptions)
│   ├── globals.css             # Tailwind CSS v4 theme and styling
│   └── layout.tsx              # Root dashboard shell and navigation
├── components/
│   ├── forms/                  # Patient creation and edit forms
│   ├── ui/                     # UI primitives (Base UI, buttons, dialogs, tables)
│   └── upload/                 # Prescription uploader, camera modal, OCR viewer
├── db/
│   ├── index.ts                # Neon client with cold-start retries & Drizzle instance
│   └── schema.ts               # PostgreSQL table schemas (patients, prescriptions)
├── lib/
│   ├── ocr/                    # Gemini Multimodal OCR and Tesseract pipelines
│   └── utils.ts                # Tailwind merge and utility helpers
├── drizzle.config.ts           # Drizzle migration and connection configuration
└── package.json
```
---
## 🗄️ Database Schema
### `patients`
| Column | Type | Description |
|---|---|---|
| `id` | `uuid` (PK) | Unique patient identifier |
| `name` | `text` | Patient full name |
| `age` | `integer` | Patient age |
| `gender` | `text` | Gender (Male, Female, Other) |
| `phone` | `text` | Contact phone number |
| `created_at` | `timestamp` | Registration timestamp |
### `prescriptions`
| Column | Type | Description |
|---|---|---|
| `id` | `uuid` (PK) | Unique prescription identifier |
| `patient_id` | `uuid` (FK) | Reference to `patients.id` |
| `image_url` | `text` | Stored prescription document / base64 preview |
| `raw_ocr` | `text` | Unprocessed OCR text output |
| `corrected_text` | `text` | AI-corrected clinical transcription |
| `ai_summary` | `text` | High-level clinical diagnosis summary |
| `medicines_json` | `jsonb` / `text` | Parsed list of medicines, dosages & frequencies |
| `doctor_notes` | `text` | Additional notes or doctor instructions |
| `tags` | `text[]` | Categorical tags (e.g. Pediatric, Antibiotics, Fever) |
| `important` | `boolean` | Starred/flagged critical medical records |
| `created_at` | `timestamp` | Record creation timestamp |
---
## 📜 Scripts
| Command | Action |
|---|---|
| `npm run dev` | Starts the development server with Turbopack |
| `npm run build` | Compiles the production build and type-checks code |
| `npm run start` | Starts the production server |
| `npx drizzle-kit push` | Applies schema changes directly to Neon PostgreSQL |
| `npx drizzle-kit studio` | Opens Drizzle Studio to inspect and browse database records |
---
## 🔒 Security & Privacy
- Prescriptions contain sensitive Patient Health Information (PHI). Do not commit production API keys or `.env` files to source control.
- Ensure appropriate clinic data consent is obtained before uploading medical images to cloud processing providers.
---
## 📄 License
This project is licensed under the [MIT License](LICENSE).
