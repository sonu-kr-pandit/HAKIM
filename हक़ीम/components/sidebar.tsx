"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, Upload, FileText, Stethoscope } from "lucide-react";
import { cn } from "@/lib/utils";

const routes = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    href: "/dashboard",
    color: "text-sky-500",
  },
  {
    label: "Prescriptions",
    icon: FileText,
    href: "/prescriptions",
    color: "text-emerald-500",
  },
  {
    label: "Patients",
    icon: Users,
    href: "/patients",
    color: "text-violet-500",
  },
  {
    label: "Upload Prescription",
    icon: Upload,
    href: "/upload",
    color: "text-pink-700",
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <div className="space-y-4 py-4 flex flex-col h-full bg-slate-900 text-white w-64 flex-shrink-0">
      <div className="px-3 py-2 flex-1">
        <Link href="/dashboard" className="flex items-center pl-3 mb-14">
          <div className="relative w-8 h-8 mr-4 bg-white rounded-lg flex items-center justify-center text-slate-900">
            <Stethoscope className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-bold">
            हक़ीम
          </h1>
        </Link>
        <div className="space-y-1.5 mt-6">
          {routes.map((route) => (
            <Link
              href={route.href}
              key={route.href}
              className={cn(
                "group flex items-center p-3 w-full justify-start font-medium rounded-xl transition-all duration-200",
                pathname.startsWith(route.href) 
                  ? "bg-white/10 text-white shadow-sm" 
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              )}
            >
              <div className="flex items-center flex-1">
                <route.icon className={cn("h-5 w-5 mr-3 transition-transform group-hover:scale-110", route.color)} />
                <span className="text-[15px]">{route.label}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
