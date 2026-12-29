import type { Metadata } from "next";
import { Toaster } from "sonner";
import { AppPreferencesProvider } from "@/components/providers/AppPreferencesProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wholesale ERP — Complete Business Management System",
  description:
    "Sales agency management system for products, categories, and sales billing.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased bg-[#f4f6fa] text-slate-900">
        <AppPreferencesProvider>
          {children}
          <Toaster position="top-right" richColors closeButton />
        </AppPreferencesProvider>
      </body>
    </html>
  );
}
