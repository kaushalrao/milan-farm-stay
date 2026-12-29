import AppLogoLoader from "@/components/ui/AppLogoLoader";

export default function NatureLoading() {
  return (
    <div className="min-h-screen bg-cream/80 backdrop-blur-md text-text-main flex items-center justify-center px-4">
      <AppLogoLoader size="lg" label="Loading..." />
    </div>
  );
}
