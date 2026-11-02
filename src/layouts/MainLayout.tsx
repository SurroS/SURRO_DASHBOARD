"use client";

import { ReactNode } from "react";
import Sidebar from "@/components/Sidebar/Sidebar";
import Header from "@/components/Header/Header";

interface MainLayoutProps {
  children: ReactNode;
  hideSidebar?: boolean;
}

export default function MainLayout({
  children,
  hideSidebar = false,
}: MainLayoutProps) {
  return (
    <div className="flex h-screen bg-gray-50">
      {!hideSidebar && <Sidebar />}
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
