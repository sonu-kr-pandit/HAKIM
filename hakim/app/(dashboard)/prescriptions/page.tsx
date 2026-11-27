import { db } from "@/db";
import { patients, prescriptions } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { FileText, Search, Upload, User, Star, AlertCircle, RefreshCw } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PrescriptionsPage(props: {
  searchParams: Promise<{ q?: string }>;
}) {
  const searchParams = await props.searchParams;
  const q = searchParams.q?.toLowerCase() || "";

  let list: {
    prescription: typeof prescriptions.$inferSelect;
    patient: typeof patients.$inferSelect;
  }[] = [];
  let isError = false;

  try {
    const records = await db
      .select({
        prescription: prescriptions,
        patient: patients,
      })
      .from(prescriptions)
      .innerJoin(patients, eq(prescriptions.patientId, patients.id))
      .orderBy(desc(prescriptions.createdAt));

    list = q
      ? records.filter(
          (r) =>
            r.patient.name.toLowerCase().includes(q) ||
            r.patient.phone.includes(q) ||
            r.prescription.aiSummary.toLowerCase().includes(q) ||
            (r.prescription.correctedText && r.prescription.correctedText.toLowerCase().includes(q))
        )
      : records;
  } catch (error) {
    console.warn("Notice: Querying prescriptions encountered delay or error:", error);
    isError = true;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Prescription Records</h2>
          <p className="text-muted-foreground mt-1">
            Browse and search all digitized prescriptions attached to your patients.
          </p>
        </div>
        <Link href="/upload">
          <Button className="gap-2">
            <Upload className="h-4 w-4" />
            Upload Prescription
          </Button>
        </Link>
      </div>

      <div className="flex items-center gap-2 max-w-sm">
        <form className="relative flex-1" action="/prescriptions">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
          <Input
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Search by patient, medicine, diagnosis..."
            className="w-full bg-white pl-9 border-slate-200"
          />
        </form>
      </div>

      {isError && (
        <Card className="bg-amber-50/60 border-amber-200">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
              <div>
                <p className="text-sm font-medium text-amber-900">Database connection is warming up</p>
                <p className="text-xs text-amber-700">Neon database compute instance is resuming. Please refresh in a moment.</p>
              </div>
            </div>
            <Link href="/prescriptions">
              <Button size="sm" variant="outline" className="gap-1.5 border-amber-300 text-amber-900 hover:bg-amber-100 bg-white">
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {list.length === 0 ? (
        <Card className="bg-white border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="h-16 w-16 rounded-full bg-slate-50 flex items-center justify-center mb-4 border border-dashed border-slate-200">
              <FileText className="h-8 w-8 text-slate-300" />
            </div>
            <h3 className="text-lg font-semibold text-slate-700">
              {isError ? "Unable to Load Prescriptions" : "No Prescriptions Found"}
            </h3>
            <p className="text-sm text-slate-400 mt-1 max-w-sm">
              {isError
                ? "Could not reach database temporarily. Click Refresh above to retry."
                : q
                ? "No records match your search criteria."
                : "Upload and digitize a prescription to attach it to a patient."}
            </p>
            {!isError && (
              <Link href="/upload" className="mt-6">
                <Button>Upload Prescription</Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {list.map(({ prescription, patient }) => (
            <Card key={prescription.id} className="relative hover:shadow-md transition-shadow bg-white flex flex-col justify-between">
              {prescription.important && (
                <div className="absolute top-3 right-3 text-amber-500 z-10" title="Important record">
                  <Star className="h-5 w-5 fill-current" />
                </div>
              )}
              <div>
                <CardHeader className="pb-3 border-b bg-slate-50/50">
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">
                      <User className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <Link href={`/patients/${patient.id}`} className="font-semibold text-slate-800 hover:text-primary transition-colors text-sm">
                        {patient.name}
                      </Link>
                      <p className="text-[11px] text-slate-400">
                        {patient.age} yrs • {patient.phone}
                      </p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-4 space-y-3">
                  {/* Thumbnail */}
                  {prescription.imageUrl && prescription.imageUrl !== "placeholder-image-url" && (
                    <div className="relative aspect-[16/9] w-full rounded-md overflow-hidden bg-slate-100 border">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={prescription.imageUrl}
                        alt="Prescription Thumbnail"
                        className="object-cover w-full h-full"
                      />
                    </div>
                  )}

                  <div className="text-xs text-slate-400">
                    Saved on {new Date(prescription.createdAt).toLocaleDateString()}
                  </div>

                  <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed">
                    {prescription.aiSummary || "No summary provided."}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {Array.isArray(prescription.tags) &&
                      prescription.tags.map((tag: string, i) => (
                        <Badge key={i} variant="secondary" className="text-[11px] font-normal">
                          {tag}
                        </Badge>
                      ))}
                  </div>
                </CardContent>
              </div>

              <div className="p-4 pt-0">
                <Link href={`/prescriptions/${prescription.id}`} className="block">
                  <Button variant="outline" className="w-full text-xs h-9 bg-white hover:bg-primary hover:text-white transition-colors">
                    View Full Prescription
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
