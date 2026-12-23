import fs from "node:fs";
import path from "node:path";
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
  const hasChefModel = fs.existsSync(
    path.join(process.cwd(), "public", "models", "chef-mascot.glb")
  );

  return (
    <NextIntlClientProvider messages={pickMessages(messages, ["FoodOrderForm", "PageShare"])}>
      <main className="min-h-screen bg-cream text-text-main font-sans">
        <FoodOrderForm hasChefModel={hasChefModel} />
      </main>
    </NextIntlClientProvider>
  );
}
