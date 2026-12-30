import { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import CoffeeOrderForm from "@/components/CoffeeOrderForm";
import { pickMessages } from "@/i18n/messages";

export const metadata: Metadata = {
  title: "Order Estate Coffee Powder | Milan Farm Stays",
  description:
    "Order authentic, shade-grown Arabica + Chicory filter coffee powder freshly roasted from Milan Farm Stay plantation in Mudigere / Chikmagalur.",
  openGraph: {
    title: "Estate Coffee Powder | Milan Farm Stays",
    description:
      "Shade-grown Arabica & Robusta filter coffee powder freshly roasted at Milan Farm Stay, Chikmagalur.",
  },
};

export default async function OrderCoffeePage() {
  const messages = await getMessages();
  return (
    <NextIntlClientProvider messages={pickMessages(messages, ["CoffeeOrderForm", "PageShare"])}>
      <main className="min-h-dvh flex flex-col bg-cream text-text-main font-sans">
        <CoffeeOrderForm />
      </main>
    </NextIntlClientProvider>
  );
}

