import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { getServerSessionUser } from '@/lib/auth-server';
import CustomerDashboard from '@/components/dashboard/CustomerDashboard';
import SuperAdminDashboard from '@/components/dashboard/SuperAdminDashboard';

// Allow request-dependent authentication and backend data access.
export const instant = false;

export default async function DashboardPage() {
  // Verify the backend HTTP-only cookie session.
  const user = await getServerSessionUser();

  // Redirect unauthenticated users to login.
  if (!user) {
    redirect('/login?redirect=%2Fdashboard');
  }

  // Super admin dashboard.
  if (user.role === 'super_admin') {
    return <SuperAdminDashboard user={user} />;
  }

  // Customer dashboard.
  if (user.role === 'customer') {
    return <CustomerDashboard user={user} />;
  }

  // Unauthorized / unrecognized role.
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#F5F8F2] px-4 py-16">
      <div className="max-w-md rounded-3xl border border-[#193F2D]/10 bg-[#FFFFFF] p-8 text-center shadow-[0_14px_34px_rgba(25,63,45,0.08)]">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <ShieldAlert size={28} />
        </span>

        <h1 className="mt-5 text-2xl font-black text-[#193F2D]">
          Unauthorized Access
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-[#829084]">
          Your account role does not have permission to access this dashboard.
        </p>

        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center rounded-full bg-[#193F2D] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#245B3C]"
        >
          Back to Home
        </Link>
      </div>
    </main>
  );
}
