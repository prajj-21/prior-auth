import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Prior_Auth · AI-assisted Prior Authorization Review",
  description:
    "AI-assisted prior authorization review on Databricks: multi-agent review, Unity Catalog and Lakebase. Built by Prajjawal.",
  authors: [{ name: "Prajjawal" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background font-sans antialiased">
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
