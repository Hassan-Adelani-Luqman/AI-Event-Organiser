import type * as React from "react";
import type { Metadata } from "next";

// Ticket pages are reached by private links; keep them out of search
export const metadata: Metadata = {
  title: "Your ticket · Spott",
  robots: { index: false, follow: false },
};

export default function TicketsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
