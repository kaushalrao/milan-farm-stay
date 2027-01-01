import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getLocale } from "next-intl/server";
import { SerwistProvider } from "@serwist/turbopack/react";
import { ThemeProvider } from "@/components/ThemeProvider";
import { SearchProvider } from "@/context/SearchContext";
import { MotionProvider } from "@/components/MotionProvider";
import LazyRootOverlays from "@/components/LazyRootOverlays";
import SearchTargetWatcher from "@/components/search/SearchTargetWatcher";
import { SUB_ROUTE_MESSAGE_NAMESPACES, SITE_URL } from "@/config/site";
import { omitMessages } from "@/i18n/messages";
import "../styles/phosphor.css";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-serif",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Milan Farm Stay | Guest Itinerary",
  description: "Curated road trips, hidden gems & unforgettable coffee estate experiences at Milan Farm Stay.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Milan Farm",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const messages = await getMessages();
  const rootMessages = omitMessages(messages, SUB_ROUTE_MESSAGE_NAMESPACES);

  return (
    <html
      lang={locale}
      className={`${inter.variable} ${playfair.variable} scroll-smooth antialiased`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="min-h-dvh flex flex-col bg-cream text-text-main font-sans overflow-x-clip">
        <NextIntlClientProvider messages={rootMessages}>
          <SerwistProvider
            swUrl="/serwist/sw.js"
            disable={process.env.NODE_ENV === "development"}
          >
            <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
              <MotionProvider>
                <SearchProvider>
                  {children}
                  <LazyRootOverlays />
                  <SearchTargetWatcher />
                </SearchProvider>
              </MotionProvider>
            </ThemeProvider>
          </SerwistProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
