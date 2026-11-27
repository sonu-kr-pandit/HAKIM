import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "हक़ीम - Medical Document Intelligence",
  description: "AI-powered document digitization platform for clinics and doctors - हक़ीम",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className="font-sans h-full antialiased"
    >
      <body className="h-full flex flex-col bg-slate-50 text-slate-900">
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
