"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

function RouteShellContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const isAdmin =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/super_admin");

  return (
    <>
      {!isAdmin && <Navbar />}
      {children}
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
