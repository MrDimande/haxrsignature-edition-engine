import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { HaxrAuthorshipMeta } from "@lib/brand/HaxrAuthorshipMeta";
import { buildRootMetadata } from "@lib/brand/authorship";
import "./globals.css";

const cormorant = localFont({
  src: "./fonts/cormorant-garamond.woff2",
  variable: "--font-display",
  weight: "400 700",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

const inter = localFont({
  src: "./fonts/inter.woff2",
  variable: "--font-body",
  weight: "300 500",
  display: "swap",
});

export const metadata: Metadata = buildRootMetadata();

export const viewport: Viewport = {
  themeColor: "#0A0705",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt"
      className={`${cormorant.variable} ${inter.variable} h-full scroll-smooth antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-[#0A0705] text-[#F5F0E8]" suppressHydrationWarning>
        <HaxrAuthorshipMeta />
        {children}
      </body>
    </html>
  );
}
