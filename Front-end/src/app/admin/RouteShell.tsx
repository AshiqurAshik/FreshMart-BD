"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import CartFlightProvider from "@/components/motion/CartFlightProvider";
import PageTransition from "@/components/motion/PageTransition";

function RouteShellContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const isAdmin =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/super_admin");

  return (
    <>
      {!isAdmin && <Navbar />}
      {!isAdmin && <CartFlightProvider />}
      {isAdmin ? children : <PageTransition>{children}</PageTransition>}
      {!isAdmin && <Footer />}
    </>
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
