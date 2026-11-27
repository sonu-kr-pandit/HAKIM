import { GoogleGenAI } from "@google/genai";

const GEMINI_PROMPT = `
You are an expert medical AI assistant specialized in digitizing handwritten and printed medical prescriptions.

Your task is to:
1. Provide a verbatim handwritten text transcription under "raw_ocr".
2. Correct and format the text logically under "corrected_text".
3. Generate a concise 1-2 sentence clinical summary under "summary".
4. Extract each medicine into a structured object with "name", "dosage", and "frequency".
5. Identify vital signs, symptoms, or important findings under "important_findings".
6. Generate context tags under "tags".

Expected JSON output format:
{
  "raw_ocr": "Verbatim text as written on the prescription",
  "corrected_text": "Corrected and logically formatted clinical prescription text",
  "summary": "1-2 sentence clinical summary of diagnosis and treatment",
  "medicines": [
    {
      "name": "Medicine Name (e.g. Calpol (250mg/5ml))",
      "dosage": "Dosage (e.g. 4 mL)",
      "frequency": "Frequency (e.g. Q6H x 3 days or TDS x 5 days)"
    }
  ],
  "important_findings": ["Finding 1", "Finding 2"],
  "tags": ["Tag1", "Tag2"]
}

Rules:
1. Never hallucinate missing medications.
2. If dosage or frequency is omitted on the prescription, leave it as an empty string.
3. Standardize common abbreviations (e.g., TDS -> TDS, SOS -> SOS, Q6H -> Q6H).
4. Return ONLY valid JSON matching the schema above.
`;

export type ProcessedPrescription = {
  raw_ocr: string;
  corrected_text: string;
  summary: string;
  medicines: {
    name: string;
    dosage: string;
    frequency: string;
  }[];
  important_findings: string[];
  tags: string[];
};

export interface ProcessOcrParams {
  imageBase64?: string;
  mimeType?: string;
  rawOcr?: string;
}

function parseDataUrl(dataUrl: string) {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
  if (match) {
    return { mimeType: match[1], base64: match[2] };
  }
  return { mimeType: "image/jpeg", base64: dataUrl };
}

export async function processOcrWithGemini(params: ProcessOcrParams | string): Promise<ProcessedPrescription> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const ai = new GoogleGenAI({ apiKey });

  const imageBase64 = typeof params === "string" ? undefined : params.imageBase64;
  const rawOcr = typeof params === "string" ? params : params.rawOcr || "";

  // Build multimodal content array
  const contents: Array<string | { inlineData: { mimeType: string; data: string } }> = [];

  if (imageBase64) {
    const parsed = parseDataUrl(imageBase64);
    contents.push({
      inlineData: {
        mimeType: parsed.mimeType,
        data: parsed.base64,
      },
    });
  }

  const promptText = GEMINI_PROMPT + (rawOcr ? `\n\nExisting OCR output for reference:\n${rawOcr}` : "");
  contents.push(promptText);

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents,
      config: {
        responseMimeType: "application/json",
      },
    });

    if (!response.text) {
      throw new Error("Empty response from Gemini");
    }

    const result = JSON.parse(response.text) as ProcessedPrescription;
    return result;
  } catch (error) {
    console.error("Gemini AI Processing Error:", error);
    throw new Error("Failed to process prescription with AI");
  }
}
