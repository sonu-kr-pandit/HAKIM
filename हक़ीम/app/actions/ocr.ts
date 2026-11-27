"use server";

import { processOcrWithGemini, ProcessedPrescription, ProcessOcrParams } from "@/lib/ocr/gemini";

export async function processPrescriptionWithAI(params: ProcessOcrParams | string) {
  if (!process.env.GEMINI_API_KEY) {
    const rawText = typeof params === "string" ? params : params.rawOcr || "Sample raw text";
    return {
      success: true,
      data: {
        raw_ocr: rawText,
        corrected_text: rawText + "\n\n(Mocked Correction)",
        summary: "Patient presents with symptoms, prescribed medication.",
        medicines: [
          { name: "Paracetamol", dosage: "500mg", frequency: "1-1-1" },
          { name: "Amoxicillin", dosage: "250mg", frequency: "1-0-1" }
        ],
        important_findings: ["Fever observed"],
        tags: ["Mock", "Fever"]
      } as ProcessedPrescription
    };
  }

  try {
    const processed = await processOcrWithGemini(params);
    return { success: true, data: processed };
  } catch (error) {
    console.error("AI processing failed:", error);
    return { success: false, error: "Failed to process prescription with AI." };
  }
}
