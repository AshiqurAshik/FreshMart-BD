"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import CartFlightProvider from "@/components/motion/CartFlightProvider";
import PageTransition from "@/components/motion/PageTransition";
import { FreshMartAiProvider } from "@/components/ai/FreshMartAiProvider";
import FloatingAiWidget from "@/components/ai/FloatingAiWidget";

function RouteShellContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const isAdmin =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/super_admin");

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <FreshMartAiProvider>
      <Navbar />
      <CartFlightProvider />
      <PageTransition>{children}</PageTransition>
      <FloatingAiWidget />
      <Footer />
    </FreshMartAiProvider>
  );
}

export default function RouteShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <RouteShellContent>{children}</RouteShellContent>
    </Suspense>
  );
}
