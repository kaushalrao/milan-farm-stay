import { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import FoodOrderForm from "@/components/FoodOrderForm";
import { pickMessages } from "@/i18n/messages";

export const metadata: Metadata = {
  title: "Prasad Home Made Food | Chef Prasad",
  description: "Order fresh, home-cooked vegetarian meals from Chef Prasad.",
  openGraph: {
    title: "Prasad Home Made Food | Chef Prasad",
    description: "Order fresh, home-cooked vegetarian meals from Chef Prasad.",
  },
};

export default async function OrderFoodPage() {
  const messages = await getMessages();
  return (
    <NextIntlClientProvider messages={pickMessages(messages, ["FoodOrderForm", "PageShare"])}>
      <main className="min-h-dvh flex flex-col bg-cream text-text-main font-sans">
        <FoodOrderForm />
      </main>
    </NextIntlClientProvider>
  );
}
