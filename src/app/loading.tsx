import { getTranslations } from "next-intl/server";
import AppLogoLoader from "@/components/ui/AppLogoLoader";

export default async function Loading() {
  const t = await getTranslations("UI");

  return (
    <div className="min-h-screen bg-cream/80 backdrop-blur-md text-text-main flex items-center justify-center px-4">
      <AppLogoLoader size="lg" label={t("loadingLabel")} />
    </div>
  );
}

