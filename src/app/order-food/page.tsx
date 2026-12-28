import { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import FoodOrderForm from "@/components/FoodOrderForm";
import { pickMessages } from "@/i18n/messages";

export const metadata: Metadata = {
  title: "Order Food | Milan Farm Stays",
  description: "Order fresh, home-cooked vegetarian meals from Prasad Home Made Food, delivered to Milan Farm Stays.",
};

export default async function OrderFoodPage() {
  const messages = await getMessages();
  return (
    <NextIntlClientProvider messages={pickMessages(messages, ["FoodOrderForm", "PageShare"])}>
      <main className="min-h-screen bg-cream text-text-main font-sans">
        <FoodOrderForm />
      </main>
    </NextIntlClientProvider>
  );
}
