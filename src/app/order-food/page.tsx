import { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import FoodOrderForm from "@/components/FoodOrderForm";
import { pickMessages } from "@/i18n/messages";

export const metadata: Metadata = {
  title: "Order Food | Milan Farm Stays",
  description: "Order fresh vegetarian food from Prasad Home Made Food directly to your farm stay.",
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
