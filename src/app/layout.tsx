import { Inter } from "next/font/google";
import type { Metadata } from "next";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"]
});

export const metadata: Metadata = {
  title: "Real-Time Messaging Queue",
  description: "Real-Time Messaging Queue Web Application Using Upstash Redis & QStash",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} min-h-screen flex flex-col font-sans`}
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  )
};