import { PrescriptionUploader } from "@/components/upload/prescription-uploader";
import { db } from "@/db";
import { patients } from "@/db/schema";
import { Suspense } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function UploadPage(props: {
  searchParams: Promise<{ patientId?: string }>;
}) {
  const searchParams = await props.searchParams;
  const patientId = searchParams.patientId;
  
  let patientList: (typeof patients.$inferSelect)[] = [];
  try {
    patientList = await db.select().from(patients);
  } catch (e) {
    console.warn("Notice: Fetching patients for upload page encountered delay or error:", e);
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Upload Prescription</h2>
          <p className="text-muted-foreground mt-1">
            Upload or capture a prescription image to digitize and analyze with AI.
          </p>
        </div>
        <Link href="/patients/new">
          <Button variant="outline" className="gap-2 bg-white">
            <Plus className="h-4 w-4" />
            Add New Patient
          </Button>
        </Link>
      </div>

      <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading Uploader...</div>}>
        <PrescriptionUploader patientId={patientId} patients={patientList} />
      </Suspense>
    </div>
  );
}
