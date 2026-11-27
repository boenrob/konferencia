import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Header, Footer } from "@/components/header";

export const metadata: Metadata = {
  title: { default: process.env.APP_NAME || "Konferencia", template: `%s | ${process.env.APP_NAME || "Konferencia"}` },
  description: "Konferenciák, programok, előadók és résztvevői közösség egy helyen.",
};

export const viewport: Viewport = { themeColor: "#1e2d89" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hu">
      <body className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
