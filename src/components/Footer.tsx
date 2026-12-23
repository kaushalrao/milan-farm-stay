import { useTranslations } from "next-intl";
import Link from "next/link";
import Image from "next/image";
import { CONTACTS, EXTERNAL_LINKS } from "@/config/site";
import { buildWhatsAppUrl } from "@/utils/browser";

export default function Footer() {
  const t = useTranslations("Footer");
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-chrome-dark text-white pt-6 pb-28 sm:pb-32 md:pt-10 md:pb-16 border-t border-white/10">
      <div className="container mx-auto px-6 max-w-6xl">
        <div className="flex flex-col md:flex-row justify-between gap-12 mb-12">
          <div className="max-w-xs">
            <div className="flex items-center gap-3 mb-3">
              <Image
                src="/images/logo-emblem-dark.png"
                alt="Milan Farm Stays"
                width={36}
                height={36}
                className="w-9 h-9 object-contain shrink-0"
              />
              <h3 className="font-serif text-2xl font-semibold tracking-tight">{t("title")}</h3>
            </div>
            <p className="text-white/70">{t("desc")}</p>
          </div>

          <div className="flex flex-col gap-4">
            <Link
              href="/stay"
              className="flex items-center gap-3 text-white/80 hover:text-white transition-colors rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B70]"
            >
              <i className="ph ph-house text-xl text-[#FF6B70]" aria-hidden="true" /> {t("stays")}
            </Link>
            <Link
              href="/order-coffee"
              className="flex items-center gap-3 text-white/80 hover:text-white transition-colors rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8A979]"
            >
              <i className="ph ph-coffee text-xl text-[#D8A979]" aria-hidden="true" /> {t("coffee")}
            </Link>
            <Link
              href="/rentals"
              className="flex items-center gap-3 text-white/80 hover:text-white transition-colors rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58C48B]"
            >
              <i className="ph ph-moped text-xl text-[#58C48B]" aria-hidden="true" /> {t("rentals")}
            </Link>
            <Link
              href="/nature"
              className="flex items-center gap-3 text-white/80 hover:text-white transition-colors rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58C48B]"
            >
              <i className="ph ph-leaf text-xl text-[#58C48B]" aria-hidden="true" /> {t("nature")}
            </Link>
            <a
              href={EXTERNAL_LINKS.stayMapsFooter}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 text-white/80 hover:text-white transition-colors rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B70]"
            >
              <i className="ph ph-map-pin text-xl text-[#FF6B70]" aria-hidden="true" /> {t("googleMaps")}
            </a>
            <a
              href={buildWhatsAppUrl(CONTACTS.hostAthula.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 text-white/80 hover:text-white transition-colors rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58C48B]"
            >
              <i className="ph ph-whatsapp-logo text-xl text-[#58C48B]" aria-hidden="true" /> {t("whatsapp")}
            </a>
            <a
              href={`tel:${CONTACTS.hostAthula.phoneE164}`}
              className="flex items-center gap-3 text-white/80 hover:text-white transition-colors rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5EB5F7]"
            >
              <i className="ph ph-phone text-xl text-[#5EB5F7]" aria-hidden="true" /> {t("callUs")}
            </a>
          </div>
        </div>

        <div className="text-center pt-8 border-t border-white/10 text-white/65 text-sm">
          <p>
            &copy; {currentYear} {t("title")}. {t("designedForGuests")}
          </p>
        </div>
      </div>
    </footer>
  );
}
