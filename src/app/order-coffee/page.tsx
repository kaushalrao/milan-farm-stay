import { Metadata } from "next";
import { NextIntlClientProvider, type AbstractIntlMessages } from "next-intl";
import { getMessages } from "next-intl/server";
import CoffeeOrderForm from "@/components/CoffeeOrderForm";

export const metadata: Metadata = {
  title: "Order Estate Coffee Powder | Milan Farm Stays",
  description:
    "Order authentic, shade-grown Arabica + Chicory filter coffee powder freshly roasted from Milan Farm Stay plantation in Mudigere / Chikmagalur.",
};

export default async function OrderCoffeePage() {
  const messages = (await getMessages()) as Record<string, unknown>;
  return (
    <NextIntlClientProvider
      messages={
        {
          CoffeeOrderForm: messages.CoffeeOrderForm,
          PageShare: messages.PageShare,
        } as AbstractIntlMessages
      }
    >
      <main className="min-h-screen bg-[#FBF9F5] dark:bg-[#121212] text-text-main font-sans">
        <CoffeeOrderForm />
      </main>
    </NextIntlClientProvider>
  );
}

