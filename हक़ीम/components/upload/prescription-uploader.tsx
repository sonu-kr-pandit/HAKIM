"use client";

import { useState, useEffect, useRef } from "react";
import { 
  UploadCloud, 
  Loader2, 
  Camera, 
  Plus, 
  RotateCcw, 
  Image as ImageIcon,
  Trash2,
  UserPlus
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { processPrescriptionWithAI } from "@/app/actions/ocr";
import { savePrescription } from "@/app/actions/prescriptions";
import { createPatient } from "@/app/actions/patients";
import { ProcessedPrescription } from "@/lib/ocr/gemini";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

type Step = "UPLOAD" | "PROCESSING" | "REVIEW";

interface PatientOption {
  id: string;
  name: string;
  age: number;
  phone: string;
}

interface MedicineItem {
  name: string;
  dosage: string;
  frequency: string;
}

export function PrescriptionUploader({
  patientId: initialPatientId,
  patients = [],
}: {
  patientId?: string;
  patients?: PatientOption[];
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [patientList, setPatientList] = useState<PatientOption[]>(patients);
  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    initialPatientId || (patients.length > 0 ? patients[0].id : "")
  );

  const [step, setStep] = useState<Step>("UPLOAD");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [savedImageUrl, setSavedImageUrl] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);

  // Processing State
  const [progress, setProgress] = useState("Waiting for image...");

  // Data State
  const [rawOcr, setRawOcr] = useState("");
  const [aiData, setAiData] = useState<ProcessedPrescription | null>(null);

  // Final Review State (editable)
  const [finalText, setFinalText] = useState("");
  const [finalSummary, setFinalSummary] = useState("");
  const [medicines, setMedicines] = useState<MedicineItem[]>([]);
  const [doctorNotes, setDoctorNotes] = useState("");
  const [isImportant, setIsImportant] = useState(false);

  // Quick Patient Creation Dialog
  const [isPatientModalOpen, setIsPatientModalOpen] = useState(false);
  const [newPatientName, setNewPatientName] = useState("");
  const [newPatientAge, setNewPatientAge] = useState<number>(30);
  const [newPatientGender, setNewPatientGender] = useState("Male");
  const [newPatientPhone, setNewPatientPhone] = useState("");
  const [isCreatingPatient, setIsCreatingPatient] = useState(false);

  const [isSaving, setIsSaving] = useState(false);

  const handleSelectedFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload a valid image file (JPG, PNG, WebP)");
      return;
    }

    setImageFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    // Read image as Base64 data URL
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSavedImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Support pasting image from clipboard (Ctrl+V)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (step !== "UPLOAD") return;
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith("image/")) {
          const file = items[i].getAsFile();
          if (file) {
            handleSelectedFile(file);
            toast.success("Image pasted from clipboard!");
            break;
          }
        }
      }
    };

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [step]);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleSelectedFile(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const resetUpload = () => {
    setImageFile(null);
    setPreviewUrl(null);
    setSavedImageUrl("");
    setRawOcr("");
    setAiData(null);
    setMedicines([]);
    setFinalText("");
    setFinalSummary("");
    setDoctorNotes("");
    setStep("UPLOAD");
  };

  const startProcessing = async () => {
    if (!imageFile && !savedImageUrl) return;

    setStep("PROCESSING");
    try {
      setProgress("Analyzing handwritten prescription with Gemini AI...");

      // Prepare image base64
      let imageBase64 = savedImageUrl;
      if (!imageBase64 && imageFile) {
        imageBase64 = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.readAsDataURL(imageFile);
        });
        setSavedImageUrl(imageBase64);
      }

      // Direct Multimodal Processing with Gemini Vision
      const aiResult = await processPrescriptionWithAI({
        imageBase64,
        mimeType: imageFile?.type || "image/jpeg",
        rawOcr: "",
      });

      if (aiResult.success && aiResult.data) {
        const data = aiResult.data;
        setAiData(data);
        setRawOcr(data.raw_ocr || "");
        setFinalText(data.corrected_text || "");
        setFinalSummary(data.summary || "");
        setMedicines(data.medicines || []);
        setStep("REVIEW");
        toast.success("Prescription analyzed successfully!");
      } else {
        throw new Error(aiResult.error || "AI processing failed");
      }
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      console.error(err);
      toast.error(err.message || "An error occurred during processing");
      setStep("UPLOAD");
    }
  };

  const updateMedicine = (index: number, field: keyof MedicineItem, value: string) => {
    setMedicines((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const addMedicine = () => {
    setMedicines((prev) => [...prev, { name: "", dosage: "", frequency: "" }]);
  };

  const removeMedicine = (index: number) => {
    setMedicines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveClick = async () => {
    if (!selectedPatientId) {
      // Prompt user to select or create a patient
      setIsPatientModalOpen(true);
      return;
    }

    await executeSave(selectedPatientId);
  };

  const executeSave = async (patientIdToUse: string) => {
    setIsSaving(true);

    const result = await savePrescription({
      patientId: patientIdToUse,
      rawOcr,
      correctedText: finalText,
      summary: finalSummary,
      medicines,
      tags: aiData?.tags || [],
      important: isImportant,
      doctorNotes,
      imageUrl: savedImageUrl || previewUrl || "placeholder-image-url",
    });

    setIsSaving(false);

    if (result.success) {
      toast.success("Prescription saved to patient record!");
      router.push(`/patients/${patientIdToUse}`);
    } else {
      toast.error(result.error);
    }
  };

  const handleCreateAndSavePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatientName.trim() || !newPatientPhone.trim()) {
      toast.error("Please enter patient name and phone number");
      return;
    }

    setIsCreatingPatient(true);
    const createRes = await createPatient({
      name: newPatientName,
      age: Number(newPatientAge) || 0,
      gender: newPatientGender,
      phone: newPatientPhone,
    });
    setIsCreatingPatient(false);

    if (createRes.success && createRes.data) {
      const createdPatient = createRes.data;
      setPatientList((prev) => [createdPatient, ...prev]);
      setSelectedPatientId(createdPatient.id);
      setIsPatientModalOpen(false);
      toast.success(`Patient ${createdPatient.name} created!`);
      await executeSave(createdPatient.id);
    } else {
      toast.error(createRes.error || "Failed to create patient");
    }
  };

  if (step === "UPLOAD") {
    return (
      <div className="space-y-6">
        {/* Upload Card */}
        <Card
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`border-2 border-dashed transition-all duration-200 bg-white ${
            isDragging
              ? "border-primary bg-primary/5 scale-[1.005]"
              : "border-slate-200 hover:border-primary/40"
          }`}
        >
          <CardContent className="flex flex-col items-center justify-center p-8 sm:p-14">
            {previewUrl ? (
              <div className="space-y-6 w-full max-w-md">
                <div className="relative aspect-[3/4] w-full rounded-xl overflow-hidden border shadow-sm bg-slate-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Prescription preview"
                    className="object-contain w-full h-full"
                  />
                </div>

                <div className="flex gap-4">
                  <Button
                    variant="outline"
                    className="flex-1 gap-1.5"
                    onClick={resetUpload}
                  >
                    <RotateCcw className="h-4 w-4" />
                    Change Image
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={startProcessing}
                  >
                    Process with AI
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center max-w-md">
                <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4 text-primary">
                  <UploadCloud className="h-10 w-10" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Upload Prescription</h3>
                <p className="text-slate-500 text-sm mb-6">
                  Drag and drop your handwritten prescription image here, or click to browse.
                </p>

                {/* Hidden File Inputs */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/jpg"
                  className="hidden"
                  onChange={handleFileInputChange}
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={handleFileInputChange}
                />

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="gap-2 shadow-xs"
                  >
                    <ImageIcon className="h-4 w-4" />
                    Select Image (JPG/PNG)
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => cameraInputRef.current?.click()}
                    className="gap-2 bg-white"
                  >
                    <Camera className="h-4 w-4" />
                    Take Photo
                  </Button>
                </div>

                <p className="text-xs text-slate-400 mt-6">
                  Supports JPG, PNG, WebP • You can also paste directly with <kbd className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-mono text-[11px]">Ctrl+V</kbd>
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (step === "PROCESSING") {
    return (
      <Card className="bg-white">
        <CardContent className="flex flex-col items-center justify-center p-24 space-y-6">
          <Loader2 className="h-12 w-12 text-primary animate-spin" />
          <h3 className="text-xl font-semibold">Analyzing Document</h3>
          <p className="text-slate-500 text-sm">{progress}</p>
        </CardContent>
      </Card>
    );
  }

  const selectedPatient = patientList.find((p) => p.id === selectedPatientId);

  return (
    <div className="space-y-6">
      {/* Patient Attachment Banner */}
      <div className="bg-white border rounded-xl p-4 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
            {selectedPatient ? selectedPatient.name.charAt(0).toUpperCase() : "?"}
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Attached to Patient Record
            </div>
            <div className="text-base font-semibold text-slate-900">
              {selectedPatient ? (
                <span>
                  {selectedPatient.name}{" "}
                  <span className="text-sm font-normal text-slate-500">
                    ({selectedPatient.age} yrs • {selectedPatient.phone})
                  </span>
                </span>
              ) : (
                <span className="text-amber-600 font-medium">
                  ⚠️ No patient selected yet — click button to attach
                </span>
              )}
            </div>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setIsPatientModalOpen(true)}
          className="bg-white hover:bg-slate-50 gap-1.5"
        >
          {selectedPatient ? "Change Patient" : "Select / Add Patient"}
        </Button>
      </div>

      <div className="grid lg:grid-cols-2 gap-8 items-start">
      {/* Left Column: Image & Raw OCR (Matching Reference Screenshot) */}
      <div className="space-y-6">
        <Card className="bg-white shadow-xs border">
          <CardContent className="p-4 space-y-4">
            <div className="relative aspect-[3/4] w-full rounded-lg overflow-hidden border bg-slate-900/5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl!}
                alt="Prescription"
                className="object-contain w-full h-full max-h-[500px]"
              />
            </div>
          </CardContent>
        </Card>

        {/* RAW OCR OUTPUT Box */}
        <Card className="bg-white shadow-xs border">
          <CardContent className="p-4 space-y-2">
            <Label className="text-muted-foreground text-xs uppercase font-bold tracking-wider">
              RAW OCR OUTPUT
            </Label>
            <div className="p-3 bg-slate-50 rounded-md text-xs font-mono text-slate-700 max-h-56 overflow-y-auto whitespace-pre-wrap border border-slate-100 leading-relaxed">
              {rawOcr || "No raw text detected."}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right Column: Corrected Text, AI Summary, Medicines, Notes */}
      <div className="space-y-6">
        <Card className="bg-white shadow-xs border">
          <CardContent className="p-6 space-y-5">
            {/* Corrected Text */}
            <div className="space-y-2">
              <Label className="text-sm font-medium text-slate-700">Corrected Text</Label>
              <Textarea
                rows={7}
                value={finalText}
                onChange={(e) => setFinalText(e.target.value)}
                className="font-mono text-sm leading-relaxed resize-none bg-white border-slate-200"
              />
            </div>

            {/* AI Summary */}
            <div className="space-y-2">
              <Label className="text-sm font-medium text-slate-700">AI Summary</Label>
              <Textarea
                rows={3}
                value={finalSummary}
                onChange={(e) => setFinalSummary(e.target.value)}
                className="text-sm leading-relaxed resize-none bg-white border-slate-200 focus-visible:ring-primary"
              />
            </div>

            {/* Extracted Medicines */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium text-slate-700">Extracted Medicines</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={addMedicine}
                  className="h-7 text-xs text-primary hover:text-primary gap-1"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Medicine
                </Button>
              </div>

              {medicines.length > 0 ? (
                <div className="space-y-2.5">
                  {medicines.map((med, i) => (
                    <div
                      key={i}
                      className="grid grid-cols-12 gap-2 items-center bg-white"
                    >
                      <Input
                        value={med.name}
                        onChange={(e) => updateMedicine(i, "name", e.target.value)}
                        className="col-span-6 text-sm bg-white border-slate-200"
                        placeholder="Medicine name"
                      />
                      <Input
                        value={med.dosage}
                        onChange={(e) => updateMedicine(i, "dosage", e.target.value)}
                        className="col-span-3 text-sm bg-white border-slate-200"
                        placeholder="Dosage"
                      />
                      <div className="col-span-3 flex items-center gap-1">
                        <Input
                          value={med.frequency}
                          onChange={(e) => updateMedicine(i, "frequency", e.target.value)}
                          className="flex-1 text-sm bg-white border-slate-200"
                          placeholder="Frequency"
                        />
                        <button
                          type="button"
                          onClick={() => removeMedicine(i)}
                          className="text-slate-400 hover:text-red-500 p-1"
                          title="Remove medicine"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500 italic py-2">No medicines identified.</p>
              )}
            </div>

            {/* Doctor's Notes */}
            <div className="space-y-2 pt-2 border-t">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium text-slate-700">Doctor&apos;s Notes (Optional)</Label>
                <label className="flex items-center gap-2 text-xs cursor-pointer text-slate-600">
                  <input
                    type="checkbox"
                    checked={isImportant}
                    onChange={(e) => setIsImportant(e.target.checked)}
                    className="rounded border-slate-300 text-amber-500 focus:ring-amber-400"
                  />
                  <span>Mark as Important</span>
                </label>
              </div>
              <Textarea
                rows={3}
                placeholder="Add your own notes here..."
                value={doctorNotes}
                onChange={(e) => setDoctorNotes(e.target.value)}
                className="bg-white border-slate-200"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button
                variant="outline"
                onClick={resetUpload}
                disabled={isSaving}
              >
                Discard
              </Button>
              <Button
                onClick={handleSaveClick}
                disabled={isSaving}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isSaving ? "Saving..." : "Save to Patient Record"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>

      {/* Patient Selection / Creation Modal */}
      <Dialog open={isPatientModalOpen} onOpenChange={setIsPatientModalOpen}>
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle>Assign Patient to Prescription</DialogTitle>
            <DialogDescription>
              Select an existing patient or quickly register a new one to store this record.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateAndSavePatient} className="space-y-4 pt-2">
            {patientList.length > 0 && (
              <div className="space-y-2 pb-3 border-b">
                <Label>Select Existing Patient</Label>
                <div className="flex gap-2">
                  <Select
                    value={selectedPatientId || null}
                    onValueChange={(val) => setSelectedPatientId(val ?? "")}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Choose registered patient..." />
                    </SelectTrigger>
                    <SelectContent>
                      {patientList.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name} ({p.age} yrs • {p.phone})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    onClick={() => {
                      if (selectedPatientId) {
                        setIsPatientModalOpen(false);
                        executeSave(selectedPatientId);
                      } else {
                        toast.error("Please select a patient");
                      }
                    }}
                    disabled={!selectedPatientId || isSaving}
                  >
                    Save
                  </Button>
                </div>
                <div className="text-center text-xs text-slate-400 font-medium py-1">OR CREATE NEW PATIENT</div>
              </div>
            )}

            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label>Patient Name</Label>
                <Input
                  placeholder="e.g. Rahul Sharma"
                  value={newPatientName}
                  onChange={(e) => setNewPatientName(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Age</Label>
                  <Input
                    type="number"
                    value={newPatientAge}
                    onChange={(e) => setNewPatientAge(Number(e.target.value))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Gender</Label>
                  <Select value={newPatientGender} onValueChange={(val) => setNewPatientGender(val || "Male")}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Female">Female</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Phone Number</Label>
                <Input
                  placeholder="e.g. 9876543210"
                  value={newPatientPhone}
                  onChange={(e) => setNewPatientPhone(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsPatientModalOpen(false)}
                disabled={isCreatingPatient}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isCreatingPatient} className="gap-1.5">
                <UserPlus className="h-4 w-4" />
                {isCreatingPatient ? "Creating..." : "Save Record"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
