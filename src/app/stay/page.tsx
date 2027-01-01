import { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import StayDirectory from "@/components/StayDirectory";
import { pickMessages } from "@/i18n/messages";

export const metadata: Metadata = {
  title: "Stay With Us - Airbnb Cottages & 4BHK Villa | Milan Farm Stays",
  description:
    "Explore our 2 BHK plantation cottages and 4 BHK grand estate villa at Milan Farm Stay in Mudigere, Chikmagalur. Pure vegetarian homestay nestled in a 3-acre coffee plantation.",
  openGraph: {
    title: "Stay With Us - Airbnb Cottages & 4BHK Villa | Milan Farm Stays",
    description:
      "Explore our 2 BHK plantation cottages and 4 BHK grand estate villa at Milan Farm Stay in Mudigere, Chikmagalur.",
    images: ["/images/stays/farm-stay-hero.jpg"],
  },
};

export default async function StayPage() {
  const messages = await getMessages();
  return (
    <NextIntlClientProvider messages={pickMessages(messages, ["Stays", "PageShare"])}>
      <StayDirectory />
    </NextIntlClientProvider>
  );
}

