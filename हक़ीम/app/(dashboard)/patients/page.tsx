import { Button } from "@/components/ui/button";
import { Plus, Search, MoreVertical, AlertCircle, RefreshCw } from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import { db } from "@/db";
import { patients } from "@/db/schema";
import { desc } from "drizzle-orm";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const dynamic = "force-dynamic";

export default async function PatientsPage(props: { searchParams: Promise<{ q?: string }> }) {
  const searchParams = await props.searchParams;
  const q = searchParams.q?.toLowerCase() || "";
  let allPatients: (typeof patients.$inferSelect)[] = [];
  let isError = false;
  
  try {
    const all = await db.select().from(patients).orderBy(desc(patients.createdAt));
    allPatients = q 
      ? all.filter(p => p.name.toLowerCase().includes(q) || p.phone.includes(q))
      : all;
  } catch (error) {
    console.warn("Notice: Fetching patients encountered delay or error:", error);
    isError = true;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Patients</h2>
          <p className="text-muted-foreground mt-1">
            Manage हक़ीम&apos;s patients and view their prescription history.
          </p>
        </div>
        <Link href="/patients/new">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Add Patient
          </Button>
        </Link>
      </div>

      <div className="flex items-center gap-2 max-w-sm">
        <form className="relative flex-1" action="/patients">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
          <Input
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Search patients..."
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
            <Link href="/patients">
              <Button size="sm" variant="outline" className="gap-1.5 border-amber-300 text-amber-900 hover:bg-amber-100 bg-white">
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      <div className="rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Age</TableHead>
              <TableHead>Gender</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {allPatients.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                  {isError ? "Database is connecting. Please refresh to load records." : "No patients found."}
                </TableCell>
              </TableRow>
            ) : (
              allPatients.map((patient) => (
                <TableRow key={patient.id}>
                  <TableCell className="font-medium">
                    <Link href={`/patients/${patient.id}`} className="text-slate-900 hover:text-primary hover:underline transition-colors">
                      {patient.name}
                    </Link>
                  </TableCell>
                  <TableCell>{patient.age}</TableCell>
                  <TableCell className="capitalize">{patient.gender}</TableCell>
                  <TableCell>{patient.phone}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-300">
                        <span className="sr-only">Open menu</span>
                        <MoreVertical className="h-4 w-4" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem className="cursor-pointer">
                          <Link href={`/patients/${patient.id}`} className="w-full block">View History</Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem className="cursor-pointer">
                          <Link href={`/upload?patientId=${patient.id}`} className="w-full block">Upload Prescription</Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem className="cursor-pointer">
                           <Link href={`/patients/${patient.id}/edit`} className="w-full block">Edit Patient</Link>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
