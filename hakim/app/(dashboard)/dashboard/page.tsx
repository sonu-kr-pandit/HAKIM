import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, FileText, Upload, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { db } from "@/db";
import { patients, prescriptions } from "@/db/schema";
import { count, desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  let patientCount = 0;
  let prescriptionCount = 0;
  let recentUploads: {
    prescription: typeof prescriptions.$inferSelect;
    patient: typeof patients.$inferSelect;
  }[] = [];

  try {
    const [patientsRes] = await db.select({ count: count() }).from(patients);
    const [prescriptionsRes] = await db.select({ count: count() }).from(prescriptions);
    patientCount = patientsRes ? Number(patientsRes.count) : 0;
    prescriptionCount = prescriptionsRes ? Number(prescriptionsRes.count) : 0;

    recentUploads = await db
      .select({
        prescription: prescriptions,
        patient: patients,
      })
      .from(prescriptions)
      .innerJoin(patients, eq(prescriptions.patientId, patients.id))
      .orderBy(desc(prescriptions.createdAt))
      .limit(5);
  } catch (error) {
    console.warn("Notice: Dashboard queries encountered delay or error:", error);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
        <div className="flex items-center gap-2">
          <Link href="/patients/new">
            <Button variant="outline" className="gap-2 bg-white">
              <Plus className="h-4 w-4" />
              Add Patient
            </Button>
          </Link>
          <Link href="/upload">
            <Button className="gap-2">
              <Upload className="h-4 w-4" />
              Upload Prescription
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-none shadow-md bg-gradient-to-br from-white to-slate-50 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Total Patients</CardTitle>
            <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
               <Users className="h-4 w-4 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-800">{patientCount}</div>
            <p className="text-xs text-slate-500 mt-1">Registered in हक़ीम</p>
          </CardContent>
        </Card>
        <Card className="border-none shadow-md bg-gradient-to-br from-white to-slate-50 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-violet-500"></div>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Total Prescriptions</CardTitle>
            <div className="h-8 w-8 rounded-full bg-violet-100 flex items-center justify-center">
              <FileText className="h-4 w-4 text-violet-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-800">{prescriptionCount}</div>
            <p className="text-xs text-slate-500 mt-1">Digitized records</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4 border-none shadow-sm">
          <CardHeader className="border-b bg-slate-50/50 flex flex-row items-center justify-between">
            <CardTitle className="text-lg text-slate-700">Recent Prescriptions</CardTitle>
            {recentUploads.length > 0 && (
              <Link href="/prescriptions" className="text-xs text-primary font-medium hover:underline">
                View all ({prescriptionCount})
              </Link>
            )}
          </CardHeader>
          <CardContent className="p-0">
            {recentUploads.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center bg-white rounded-b-xl">
                <div className="h-16 w-16 rounded-full bg-slate-50 flex items-center justify-center mb-4 border border-dashed border-slate-200">
                  <FileText className="h-8 w-8 text-slate-300" />
                </div>
                <p className="text-slate-600 font-medium text-lg">No recent uploads</p>
                <p className="text-sm text-slate-400 mt-1 max-w-xs">Upload a prescription to start digitizing your patient records.</p>
                <Link href="/upload" className="mt-6">
                  <Button variant="outline" className="rounded-full px-6">Upload Now</Button>
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 bg-white rounded-b-xl">
                {recentUploads.map(({ prescription, patient }) => (
                  <div key={prescription.id} className="p-4 flex items-center justify-between hover:bg-slate-50/80 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                        {patient.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <Link href={`/patients/${patient.id}`} className="font-semibold text-slate-800 hover:text-primary transition-colors text-sm">
                          {patient.name}
                        </Link>
                        <p className="text-xs text-slate-500 line-clamp-1 max-w-sm mt-0.5">
                          {prescription.aiSummary || "Prescription digitized"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-400">
                        {new Date(prescription.createdAt).toLocaleDateString()}
                      </span>
                      <Link href={`/prescriptions/${prescription.id}`}>
                        <Button size="sm" variant="outline" className="h-8 text-xs bg-white">
                          View
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        
        <Card className="col-span-3 border-none shadow-sm">
          <CardHeader className="border-b bg-slate-50/50">
            <CardTitle className="text-lg text-slate-700">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4 bg-white rounded-b-xl">
            <Link href="/upload" className="block w-full group">
               <div className="flex items-center p-4 border rounded-xl hover:border-primary/30 hover:bg-primary/5 transition-all cursor-pointer">
                 <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center mr-4 group-hover:scale-105 transition-transform">
                    <Upload className="h-6 w-6 text-primary" />
                 </div>
                 <div>
                    <h4 className="font-semibold text-slate-800">Upload Prescription</h4>
                    <p className="text-sm text-slate-500 mt-0.5">Scan and digitize a new record</p>
                 </div>
               </div>
            </Link>
            <Link href="/prescriptions" className="block w-full group">
               <div className="flex items-center p-4 border rounded-xl hover:border-emerald-500/30 hover:bg-emerald-50 transition-all cursor-pointer">
                 <div className="h-12 w-12 rounded-xl bg-emerald-500/10 flex items-center justify-center mr-4 group-hover:scale-105 transition-transform">
                    <FileText className="h-6 w-6 text-emerald-600" />
                 </div>
                 <div>
                    <h4 className="font-semibold text-slate-800">Prescription Records</h4>
                    <p className="text-sm text-slate-500 mt-0.5">Browse all saved prescriptions</p>
                 </div>
               </div>
            </Link>
            <Link href="/patients" className="block w-full group">
               <div className="flex items-center p-4 border rounded-xl hover:border-violet-500/30 hover:bg-violet-50 transition-all cursor-pointer">
                 <div className="h-12 w-12 rounded-xl bg-violet-500/10 flex items-center justify-center mr-4 group-hover:scale-105 transition-transform">
                    <Users className="h-6 w-6 text-violet-500" />
                 </div>
                 <div>
                    <h4 className="font-semibold text-slate-800">Manage Patients</h4>
                    <p className="text-sm text-slate-500 mt-0.5">View and edit patient details</p>
                 </div>
               </div>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
