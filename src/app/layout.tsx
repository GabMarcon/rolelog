import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { Header } from "@/components/layout/Header";
import { BottomNav } from "@/components/layout/BottomNav";
import { ServiceWorkerRegistrar } from "@/components/layout/ServiceWorkerRegistrar";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Role",
  description:
    "PWA privado para registrar rolês, fotos, vídeos curtos, pérolas e retrospectivas do grupo.",
  icons: {
    icon: "/icons/icon-192x192.png",
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Role",
  },
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} dark`}>
      <body className="min-h-dvh overflow-x-hidden bg-zinc-950 font-sans text-zinc-50 antialiased selection:bg-pink-500/30 selection:text-pink-200">
        <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-x-hidden bg-zinc-950">
          <Header />
          <main className="flex-1 px-4 pt-4 pb-[calc(7rem+env(safe-area-inset-bottom))]">
            {children}
          </main>
          <BottomNav />
        </div>
        <Toaster theme="dark" position="top-center" />
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
