export default function Loading() {
  return (
    <div
      className="min-h-screen bg-cream text-text-main flex items-center justify-center px-4"
      role="status"
      aria-live="polite"
      aria-label="Loading page"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 rounded-full border-3 border-border-strong border-t-airbnb-coral animate-spin" />
        <span className="text-xs font-semibold text-text-muted tracking-wide uppercase">
          Loading...
        </span>
      </div>
    </div>
  );
}

