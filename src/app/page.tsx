import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import TripCards from "@/components/TripCards";
import StaySection from "@/components/StaySection";
import HomeCook from "@/components/HomeCook";
import HomeDelivery from "@/components/HomeDelivery";
import JioMartDelivery from "@/components/JioMartDelivery";
import HostProfile from "@/components/HostProfile";
import ShareButton from "@/components/ShareButton";
import Footer from "@/components/Footer";
import TravelRentalsCard from "@/components/TravelRentalsCard";
import CoffeeShowcaseCard from "@/components/CoffeeShowcaseCard";
import NatureShowcaseCard from "@/components/nature/NatureShowcaseCard";
import MobileBottomNav from "@/components/MobileBottomNav";
import SectionHeading from "@/components/ui/SectionHeading";
import { CONTACTS } from "@/config/site";
import { useTranslations } from "next-intl";

const ITINERARY_META: Record<string, { title: string; description: string }> = {
  "1": {
    title: "Day 1: The Road Trip | Milan Farm Stays",
    description: "8 Stops · 265 km · ~6 hrs — Bangalore to Milan Farm Stays scenic NH75 drive, Belur & Yagachi stops.",
  },
  "2": {
    title: "Day 2: Chikmagalur Adventure | Milan Farm Stays",
    description: "6 Stops · 90 km · 8 hrs — Mullayanagiri Peak, Baba Budangiri, Jhari Waterfalls & Hirekolale Lake.",
  },
  "3": {
    title: "Day 3: Mudigere Exploration | Milan Farm Stays",
    description: "3 Stops · 70 km — Devaramane Viewpoint, Bettada Bhairaveshwara & heritage Malnad coffee trails.",
  },
  "4": {
    title: "Day 4: Kalasa & Kelagur Route | Milan Farm Stays",
    description: "5 Stops · 110 km — Kelagur Tea Estate, Horanadu Annapoorneshwari Temple & hanging bridge.",
  },
  "5": {
    title: "Chikmagalur Treks | Milan Farm Stays",
    description: "3 Curated Trails — Netravati Peak, Kudremukh & Bandaje Falls with trailheads, permits & elevation.",
  },
};

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ day?: string; trip?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const dayId = params.day || params.trip;
  const meta = dayId ? ITINERARY_META[dayId] : undefined;

  if (!meta || !dayId) {
    return {};
  }

  const ogImageUrl = `/api/og/itinerary?day=${dayId}`;
  return {
    title: meta.title,
    description: meta.description,
    openGraph: {
      title: meta.title,
      description: meta.description,
      url: `/?day=${dayId}`,
      type: "website",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          type: "image/png",
          alt: meta.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.description,
      images: [ogImageUrl],
    },
  };
}

export default function Home() {
  const t = useTranslations("Page");

  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <TripCards />

        {/* Section 1: Contacts / Meet Your Hosts */}
        <section className="pt-2 md:pt-6 pb-2 md:pb-4 scroll-mt-24" id="contacts">
          <div className="container mx-auto px-4 sm:px-6 max-w-5xl lg:max-w-7xl">
            <SectionHeading title={t("yourHosts")} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6 max-w-4xl mx-auto lg:max-w-5xl items-stretch">
              <HostProfile
                id="host-athula"
                name={t("host1Name")}
                role={t("host1Role")}
                image="/images/athula_profile.jpeg"
                imgClass="w-full h-full object-cover scale-[1.7] origin-[30%_20%]"
                desc={t("host1Desc")}
                years={t("host1Years")}
                phone={CONTACTS.hostAthula.phoneLocal}
              />
              <HostProfile
                id="host-kaushal"
                name={t("host2Name")}
                role={t("host2Role")}
                image="/images/kaushal.jpg"
                desc={t("host2Desc")}
                years={t("host2Years")}
                phone={CONTACTS.hostKaushal.phoneLocal}
              />
            </div>
          </div>
        </section>

        {/* Food & Delivery Section (including Estate Coffee) */}
        <section className="pt-2 pb-5 md:pt-4 md:pb-6 scroll-mt-24" id="food">
          <div className="container mx-auto px-4 sm:px-6 max-w-5xl lg:max-w-7xl">
            <SectionHeading title={t("foodAndDelivery")} />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6 items-stretch">
              <HomeCook />
              <HomeDelivery />
              <JioMartDelivery />
              <CoffeeShowcaseCard />
            </div>
          </div>
        </section>

        <section className="pt-2 pb-5 md:pt-4 md:pb-6 scroll-mt-24" id="taxi">
          <div className="container mx-auto px-4 sm:px-6 max-w-5xl lg:max-w-7xl">
            <SectionHeading title={t("travelAndRentals")} className="mb-4 md:mb-5" />

            <TravelRentalsCard />
          </div>
        </section>

        <section className="pt-2 pb-5 md:pt-4 md:pb-6 scroll-mt-24" id="nature">
          <div className="container mx-auto px-4 sm:px-6 max-w-5xl lg:max-w-7xl">
            <SectionHeading title={t("natureSectionTitle")} className="mb-4 md:mb-5" />

            <NatureShowcaseCard />
          </div>
        </section>

        <StaySection />

        <ShareButton />
      </main>
      <Footer />
      <MobileBottomNav />
    </>
  );
}
