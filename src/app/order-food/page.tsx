import { Metadata } from "next";
import { NextIntlClientProvider, type AbstractIntlMessages } from "next-intl";
import { getMessages } from "next-intl/server";
import FoodOrderForm from "@/components/FoodOrderForm";

export const metadata: Metadata = {
  title: "Order Food | Milan Farm Stays",
  description: "Order fresh vegetarian food from Prasad Home Made Food directly to your farm stay.",
};

export default async function OrderFoodPage() {
  const messages = (await getMessages()) as Record<string, unknown>;
  return (
    <NextIntlClientProvider
      messages={
        {
          FoodOrderForm: messages.FoodOrderForm,
          PageShare: messages.PageShare,
        } as AbstractIntlMessages
      }
    >
      <main className="min-h-screen bg-[#FCFBF8] dark:bg-[#1C1C1C] text-text-main font-sans">
        <FoodOrderForm />
      </main>
    </NextIntlClientProvider>
  );
}
