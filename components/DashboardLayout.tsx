"use client";

import React, { ReactNode } from "react";

export function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen w-full bg-background text-foreground">
      {children}
    </main>
  );
}
