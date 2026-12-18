import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { NextIntlClientProvider, type AbstractIntlMessages } from "next-intl";
import { getMessages, getLocale } from "next-intl/server";
import { SerwistProvider } from "@serwist/turbopack/react";
import { ThemeProvider } from "@/components/ThemeProvider";
import { SearchProvider } from "@/context/SearchContext";
import { MotionProvider } from "@/components/MotionProvider";
import LazyRootOverlays from "@/components/LazyRootOverlays";
import SearchTargetWatcher from "@/components/search/SearchTargetWatcher";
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

export const metadata: Metadata = {
  title: "Milan Farm Stays | Guest Itinerary",
  description: "Curated road trips, hidden gems & unforgettable coffee estate experiences at Milan Farm Stays.",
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

  // Exclude sub-route-only namespaces (CoffeeOrderForm, FoodOrderForm, Rentals, PageShare, TripPlanner) from root HTML
  const {
    CoffeeOrderForm: _coffee,
    FoodOrderForm: _food,
    Rentals: _rentals,
    PageShare: _pageShare,
    TripPlanner: _tripPlanner,
    ...rootMessages
  } = messages as Record<string, unknown>;
  void _coffee;
  void _food;
  void _rentals;
  void _pageShare;
  void _tripPlanner;

  return (
    <html
      lang={locale}
      className={`${inter.variable} ${playfair.variable} scroll-smooth antialiased`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="min-h-screen flex flex-col bg-cream text-text-main font-sans overflow-x-hidden">
        <NextIntlClientProvider messages={rootMessages as AbstractIntlMessages}>
          <SerwistProvider
            swUrl="/serwist/sw.js"
            disable={process.env.NODE_ENV === "development"}
          >
            <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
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
