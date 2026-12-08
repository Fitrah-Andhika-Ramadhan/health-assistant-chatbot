import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Health Assistant — Teman informasi kesehatan",
  description: "Informasi dan edukasi kesehatan dengan sumber yang dapat ditelusuri.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
