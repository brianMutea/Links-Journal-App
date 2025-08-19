import { ReactNode } from "react";
import { Navbar } from "@/components/common/Navbar";
import { Toaster } from "sonner";

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-grow container mx-auto py-8">
        {children}
      </main>
      <Toaster />
    </div>
  );
}