import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SupplyShield × DefenceOps | SCM Intelligence Platform",
  description: "Real-time supply chain risk intelligence + defence procurement analytics.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen" style={{ background: "var(--bg-base)" }}>
        {children}
      </body>
    </html>
  );
}
