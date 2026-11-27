import { db } from "@/db";
import { patients, prescriptions } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Upload, ArrowLeft, Star, FileText } from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function PatientDetailPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  
  let patient: typeof patients.$inferSelect | undefined;
  let patientHistory: (typeof prescriptions.$inferSelect)[] = [];

  try {
    const [foundPatient] = await db.select().from(patients).where(eq(patients.id, params.id));
    patient = foundPatient;
    
    if (patient) {
      patientHistory = await db
        .select()
        .from(prescriptions)
        .where(eq(prescriptions.patientId, patient.id))
        .orderBy(desc(prescriptions.important), desc(prescriptions.createdAt));
    }
  } catch (error) {
    console.warn("Notice: Fetching patient history encountered delay or error:", error);
  }

  if (!patient) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/patients">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <h2 className="text-3xl font-bold tracking-tight">{patient.name}</h2>
          <p className="text-muted-foreground mt-1">
            {patient.age} yrs • {patient.gender} • {patient.phone}
          </p>
        </div>
        <Link href={`/upload?patientId=${patient.id}`}>
          <Button className="gap-2">
            <Upload className="h-4 w-4" />
            Upload Prescription
          </Button>
        </Link>
      </div>

      <div className="mt-8">
        <h3 className="text-xl font-semibold mb-4">Prescription History</h3>
        
        {patientHistory.length === 0 ? (
          <Card className="bg-slate-50 border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="h-12 w-12 text-slate-300 mb-4" />
              <p className="text-slate-500 font-medium">No prescriptions yet</p>
              <p className="text-sm text-slate-400 mb-4">Upload a prescription to get started.</p>
              <Link href={`/upload?patientId=${patient.id}`}>
                <Button variant="outline">Upload First Prescription</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {patientHistory.map((prescription) => (
              <Card key={prescription.id} className="relative hover:shadow-md transition">
                {prescription.important && (
                  <div className="absolute top-3 right-3 text-amber-500">
                    <Star className="h-5 w-5 fill-current" />
                  </div>
                )}
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center justify-between">
                    <span>{new Date(prescription.createdAt).toLocaleDateString()}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {prescription.imageUrl && prescription.imageUrl !== "placeholder-image-url" && (
                    <div className="relative aspect-[16/9] w-full rounded-md overflow-hidden bg-slate-100 border">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={prescription.imageUrl}
                        alt="Prescription Document"
                        className="object-cover w-full h-full"
                      />
                    </div>
                  )}
                  <div className="text-sm line-clamp-3 text-slate-600">
                    {prescription.aiSummary || "No summary available."}
                  </div>
                  
                  <div className="flex flex-wrap gap-2 pt-2">
                    {Array.isArray(prescription.tags) && prescription.tags.map((tag: string, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>

                  <Link href={`/prescriptions/${prescription.id}`} className="block mt-4">
                    <Button variant="outline" className="w-full text-primary border-primary/20 hover:bg-primary/5">
                      View Details
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
