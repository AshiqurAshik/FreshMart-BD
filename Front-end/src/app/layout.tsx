
import type { Metadata } from "next";
import "./globals.css";

import RouteShell from "./admin/RouteShell";
import ToastProvider from "@/components/ui/ToastProvider";

export const metadata: Metadata = {
  title: "FreshMart BD | Fresh groceries, delivered",
  description:
    "Shop fresh fruits, vegetables, groceries and everyday essentials at FreshMart BD.",
  icons: {
    icon: "/icon.png",
    shortcut: "/icon.png",
    apple: "/apple-icon.png",
  },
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
        <RouteShell>{children}</RouteShell>
      </body>
    </html>
  );
}
