
import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import ToastProvider from "@/components/ui/ToastProvider";

export const metadata: Metadata = {
  title: "FreshMart BD | Fresh groceries, delivered",
  description:
    "Shop fresh fruits, vegetables, groceries and everyday essentials at FreshMart BD.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-page-bg text-text-body antialiased">
        <ToastProvider />

        <Suspense fallback={null}>
          <Navbar />
        </Suspense>

        {children}

        <Footer />
      </body>
    </html>
  );
}
