import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import Footer from "@/components/Footer";
import MobileBottomNav from "@/components/MobileBottomNav";
import BiodiversityDirectory from "@/components/nature/BiodiversityDirectory";
import { pickMessages } from "@/i18n/messages";

export const metadata: Metadata = {
  title: "Western Ghats Biodiversity | Milan Farm Stays",
  description:
    "Explore verified birds, butterflies, flora, and wildlife spotted within 15 km of Milan Farm Stays in Mudigere, Western Ghats.",
  openGraph: {
    title: "Western Ghats Biodiversity | Milan Farm Stays",
    description:
      "Verified iNaturalist wildlife, bird, butterfly, and flora sightings within 15 km of Milan Farm Stays in the Western Ghats.",
  },
};

export default async function NaturePage() {
  const messages = await getMessages();

  return (
    <>
      <NextIntlClientProvider messages={pickMessages(messages, ["Biodiversity", "PageShare"])}>
        <BiodiversityDirectory />
      </NextIntlClientProvider>
      <Footer />
      <MobileBottomNav />
    </>
  );
}
