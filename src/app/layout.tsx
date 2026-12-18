import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { BusyOverlay } from "@/components/ui/busy-overlay";
import { SoundControl } from "@/components/ui/sound-control";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Secret Santa", template: "%s · Secret Santa" },
  description: "Draw names fairly, collect wishlists and unwrap your match, all from one link.",
};

export const viewport: Viewport = { themeColor: "#B91C1C" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-dvh font-sans">
        <ToastProvider>{children}</ToastProvider>
        <BusyOverlay />
        {/* Reads the pathname, which is dynamic on some routes. */}
        <Suspense fallback={null}>
          <SoundControl />
        </Suspense>
      </body>
    </html>
  );
}
