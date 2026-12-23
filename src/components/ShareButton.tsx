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

        <div className="bg-warm-white/95 backdrop-blur-md border border-success-border rounded-[1.5rem] p-5 md:p-6 shadow-md relative overflow-hidden flex flex-col md:flex-row items-center gap-4 md:gap-6">
          <i className="ph-fill ph-paper-plane-tilt absolute -top-4 -right-4 text-[120px] text-success/[0.04] rotate-[-15deg] pointer-events-none"></i>
          
          <div className="hidden md:flex w-14 h-14 shrink-0 bg-success-soft rounded-2xl items-center justify-center text-success text-2xl shadow-sm border border-success-border">
            <i className="ph-fill ph-share-network"></i>
          </div>

          <div className="flex-1 text-center md:text-left relative z-10">
            <p className="text-text-secondary text-[15px] md:text-base leading-snug">
              {t("description")}
            </p>
          </div>
          
          <a
            href={whatsappLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-2 w-full md:w-auto px-6 md:px-8 py-3.5 bg-whatsapp text-white rounded-xl font-semibold text-[17px] transition-all hover:bg-whatsapp-hover hover:-translate-y-0.5 shadow-md shadow-whatsapp/25 hover:shadow-lg relative z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
          >
            <i className="ph-fill ph-whatsapp-logo text-[22px]"></i> {t("shareOnWhatsapp")}
          </a>
        </div>
      </div>
    </section>
  );
}
