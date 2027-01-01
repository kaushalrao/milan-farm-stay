import { useTranslations } from "next-intl";
import SectionHeading from "@/components/ui/SectionHeading";
import { SITE_URL } from "@/config/site";
import { buildWhatsAppUrl } from "@/utils/browser";

export default function ShareButton() {
  const t = useTranslations("ShareButton");
  const shareText = t("shareText");
  const whatsappLink = buildWhatsAppUrl(null, `${shareText}\n\n${SITE_URL}/`);

  return (
    <section className="pt-2 pb-4 md:pt-4 md:pb-6 px-4 md:px-6 relative z-10" id="share">
      <div className="container mx-auto max-w-5xl lg:max-w-7xl relative">
        <SectionHeading title={t("shareGuide")} as="h3" size="md" className="mb-4 md:mb-5" />

        <div className="bg-warm-white border border-border rounded-2xl md:rounded-3xl p-4 md:p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3.5 md:gap-5">
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <div className="w-10 h-10 md:w-12 md:h-12 shrink-0 bg-soft-beige rounded-full flex items-center justify-center text-dark text-lg md:text-xl border border-border">
              <i className="ph-fill ph-share-network" aria-hidden="true"></i>
            </div>

            <p className="text-text-secondary text-xs sm:text-sm leading-relaxed">
              {t("description")}
            </p>
          </div>

          <a
            href={whatsappLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-2 w-full md:w-auto min-h-[44px] px-5 py-2.5 bg-whatsapp hover:bg-whatsapp-hover text-white rounded-xl font-semibold text-xs sm:text-sm transition-colors shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
          >
            <i className="ph-fill ph-whatsapp-logo text-base sm:text-lg" aria-hidden="true"></i>
            <span>{t("shareOnWhatsapp")}</span>
          </a>
        </div>
      </div>
    </section>
  );
}
