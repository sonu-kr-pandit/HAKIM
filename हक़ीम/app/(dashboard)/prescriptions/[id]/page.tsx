import { db } from "@/db";
import { patients, prescriptions } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CheckCircle, FileImage, ExternalLink, Stethoscope } from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";

export const dynamic = "force-dynamic";

export default async function PrescriptionDetailPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;

  let prescription: {
    prescription: typeof prescriptions.$inferSelect;
    patient: typeof patients.$inferSelect;
  } | undefined;

  try {
    const [found] = await db
      .select({
        prescription: prescriptions,
        patient: patients,
      })
      .from(prescriptions)
      .innerJoin(patients, eq(prescriptions.patientId, patients.id))
      .where(eq(prescriptions.id, params.id));
    prescription = found;
  } catch (error) {
    console.warn("Notice: Fetching prescription detail encountered delay or error:", error);
  }

  if (!prescription) {
    notFound();
  }

  const p = prescription.prescription;
  const patient = prescription.patient;
  
  // Ensure we safely parse medicines if it's a string from db
  let medicines: { name: string; dosage?: string; frequency?: string }[] = [];
  try {
    medicines = typeof p.medicinesJson === 'string' ? JSON.parse(p.medicinesJson) : (p.medicinesJson as { name: string; dosage?: string; frequency?: string }[]);
    if (!Array.isArray(medicines)) medicines = [];
  } catch {
    medicines = [];
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-4">
        <Link href={`/patients/${patient.id}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <h2 className="text-3xl font-bold tracking-tight">Prescription Details</h2>
          <p className="text-muted-foreground mt-1">
            For {patient.name} • Saved on {new Date(p.createdAt).toLocaleDateString()}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8 mt-8">
        <div className="space-y-6">
          <Card>
             <CardHeader>
               <CardTitle className="text-lg flex items-center justify-between">
                 <div className="flex items-center gap-2">
                   <FileImage className="h-5 w-5" />
                   Original Document
                 </div>
                 {p.imageUrl && p.imageUrl !== "placeholder-image-url" && (
                   <a 
                     href={p.imageUrl} 
                     target="_blank" 
                     rel="noopener noreferrer"
                     className="text-xs text-primary hover:underline flex items-center gap-1 font-normal"
                   >
                     <ExternalLink className="h-3.5 w-3.5" />
                     Full Size
                   </a>
                 )}
               </CardTitle>
             </CardHeader>
             <CardContent className="space-y-6">
               <div className="relative aspect-[3/4] w-full bg-slate-900/5 rounded-lg border flex items-center justify-center overflow-hidden">
                 {p.imageUrl && p.imageUrl !== "placeholder-image-url" ? (
                   // eslint-disable-next-line @next/next/no-img-element
                   <img 
                     src={p.imageUrl} 
                     alt="Original Prescription" 
                     className="object-contain w-full h-full max-h-[550px]"
                   />
                 ) : (
                   <div className="flex flex-col items-center justify-center text-slate-400 p-6 text-center">
                     <FileImage className="h-12 w-12 mb-2 stroke-1" />
                     <p className="text-sm">No original image preview available</p>
                   </div>
                 )}
               </div>
               
               <div className="space-y-2">
                 <Label className="text-muted-foreground text-xs uppercase font-bold tracking-wider">Raw OCR Extraction</Label>
                 <div className="p-4 bg-slate-50 rounded-md text-xs font-mono text-slate-600 max-h-60 overflow-y-auto whitespace-pre-wrap border border-slate-100">
                   {p.rawOcr || "No raw text available."}
                 </div>
               </div>
             </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-primary/20 shadow-sm">
            <CardContent className="p-6 space-y-6">
               <div className="flex items-center justify-between border-b pb-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                     <CheckCircle className="h-5 w-5 text-emerald-500" />
                     Processed Information
                  </h3>
                  {p.important && (
                    <Badge variant="default" className="bg-amber-500 hover:bg-amber-600">Important</Badge>
                  )}
               </div>

               <div className="space-y-4">
                 <div className="space-y-2">
                   <Label className="font-semibold text-slate-700">Diagnosis & Summary</Label>
                   <p className="text-slate-600 leading-relaxed bg-primary/5 p-4 rounded-md">
                     {p.aiSummary || "No summary provided."}
                   </p>
                 </div>

                 <div className="space-y-3 pt-2">
                    <Label className="font-semibold text-slate-700 flex items-center gap-2">
                      <Stethoscope className="h-4 w-4" />
                      Prescribed Medicines
                    </Label>
                    {medicines.length > 0 ? (
                      <div className="border rounded-md overflow-hidden">
                        <table className="w-full text-sm">
                          <thead className="bg-slate-50 border-b">
                            <tr>
                              <th className="text-left py-2 px-3 font-medium text-slate-500">Medicine</th>
                              <th className="text-left py-2 px-3 font-medium text-slate-500">Dosage</th>
                              <th className="text-left py-2 px-3 font-medium text-slate-500">Frequency</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            {medicines.map((med, i: number) => (
                              <tr key={i} className="bg-white">
                                <td className="py-2 px-3 font-medium">{med.name}</td>
                                <td className="py-2 px-3 text-slate-600">{med.dosage}</td>
                                <td className="py-2 px-3 text-slate-600">{med.frequency}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500 italic">No medicines listed in this prescription.</p>
                    )}
                 </div>
                 
                 {p.doctorNotes && (
                   <div className="space-y-2 pt-2">
                     <Label className="font-semibold text-slate-700">Doctor&apos;s Additional Notes</Label>
                     <p className="text-slate-600 bg-amber-50/50 p-4 rounded-md text-sm border border-amber-100">
                       {p.doctorNotes}
                     </p>
                   </div>
                 )}

                 <div className="pt-4 flex flex-wrap gap-2">
                   {Array.isArray(p.tags) && p.tags.map((tag: string, i: number) => (
                     <Badge key={i} variant="outline" className="bg-slate-50 text-slate-600 border-slate-200">
                       {tag}
                     </Badge>
                   ))}
                 </div>
               </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
