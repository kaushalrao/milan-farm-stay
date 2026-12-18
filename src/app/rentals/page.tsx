import { Metadata } from "next";
import { NextIntlClientProvider, type AbstractIntlMessages } from "next-intl";
import { getMessages } from "next-intl/server";
import RentalsDirectory from "@/components/RentalsDirectory";

export const metadata: Metadata = {
  title: "Self-Drive Vehicle Rentals & Local Taxis | Milan Farm Stays",
  description:
    "Book self-drive bikes, scooters, and cars in Sakleshpur (selfdrive.bike) and Chikmagalur, or find trusted local taxis for Milan Farm Stay guests.",
};

export default async function RentalsPage() {
  const messages = (await getMessages()) as Record<string, unknown>;
  return (
    <NextIntlClientProvider
      messages={
        {
          Rentals: messages.Rentals,
          PageShare: messages.PageShare,
        } as AbstractIntlMessages
      }
    >
      <RentalsDirectory />
    </NextIntlClientProvider>
  );
}

