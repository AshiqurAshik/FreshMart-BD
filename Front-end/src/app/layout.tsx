import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: "FreshMart BD | Fresh groceries, delivered",
  description: "Shop fresh fruits, vegetables, groceries and everyday essentials at FreshMart BD.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#fbfcf8] text-[#17251d] antialiased">
        <Navbar />
        {children}
        <Footer />
      </body>
    </html>
  );
}
