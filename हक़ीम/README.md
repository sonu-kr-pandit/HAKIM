# हक़ीम (Hakeem) - Clinic Prescription & Patient Intelligence

हक़ीम is an AI-powered medical document and prescription digitization platform designed for clinics and healthcare providers.

## Features

- **Prescription Digitization**: Upload prescription images and extract handwritten/printed notes via OCR.
- **AI Processing**: Gemini-powered medical analysis and structuring of medications, dosages, and diagnostic summaries.
- **Patient Management**: Register, view, and maintain complete prescription histories for patients.
- **Modern UI**: Clean Next.js 16 + Tailwind CSS + Lucide icons dashboard.

## Setup Instructions

### 1. Install Dependencies

From the project root:
```bash
npm run dev
# or enter the app directory:
cd हक़ीम
npm install
```

### 2. Environment Variables

Create a `.env.local` file inside the `हक़ीम` directory (see `.env.example`):

```env
# Neon PostgreSQL database URL
DATABASE_URL=postgres://...

# Google Gemini API key (optional - mock responses provided when not set)
GEMINI_API_KEY=your_key_here
```

### 3. Database Migrations (Optional with Neon)

```bash
cd हक़ीम
npx drizzle-kit push
```

### 4. Run Development Server

```bash
cd हक़ीम
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.
