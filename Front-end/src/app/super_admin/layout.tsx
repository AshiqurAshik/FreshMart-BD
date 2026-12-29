'use client';

import {
  useEffect,
  useState,
  type ReactNode,
} from 'react';

import Sidebar from '@/components/super_admin/Sidebar';
import Header from '@/components/super_admin/Header';

type SuperAdminLayoutProps = {
  children: ReactNode;
};

export default function SuperAdminLayout({
  children,
}: SuperAdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] =
    useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSidebarOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener(
        'keydown',
        handleKeyDown
      );
    };
  }, []);

  return (
    <div
      id="super-admin-layout"
      className="min-h-screen bg-page-bg"
    >
      {/* Hide Customer Navbar and Footer */}
      <style>{`
        /* Hide Customer Navbar and Announcement Bar */
        body:has(#super-admin-layout) > header {
          display: none !important;
        }

        /* Hide Customer Footer except Copyright Bar */
        body:has(#super-admin-layout) > footer > div:not(:last-child) {
          display: none !important;
        }
      `}</style>

      <div className="mx-auto flex max-w-[1600px] items-start gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* Sidebar Navigation */}
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        {/* Main Dashboard Area */}
        <div className="min-w-0 flex-1">
          <Header
            isOpen={sidebarOpen}
            onMenuClick={() => setSidebarOpen(true)}
          />

          {/* Page Content */}
          <main className="mt-6">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}