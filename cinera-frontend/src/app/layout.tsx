import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CINERA - Script Management",
  description: "Professional screenplay parsing and location management for film production",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-black text-white antialiased">
        {children}
      </body>
    </html>
  );
}
