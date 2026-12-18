import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-cream text-text-main flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-warm-white border border-border rounded-3xl p-6 sm:p-8 shadow-sm text-center">
        <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-accent-soft text-airbnb-coral border border-airbnb-coral/25 flex items-center justify-center">
          <i className="ph-fill ph-compass text-3xl" aria-hidden="true"></i>
        </div>
        <p className="text-xs font-bold uppercase tracking-widest text-airbnb-coral mb-2">
          404 • Page Not Found
        </p>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark mb-2">
          Lost on the estate trail?
        </h1>
        <p className="text-sm text-text-secondary leading-relaxed mb-6">
          The page you are looking for doesn&apos;t exist or may have moved. Head back to explore the guest guide.
        </p>
        <div className="flex flex-col gap-2.5">
          <Link
            href="/"
            className="w-full py-3 px-4 rounded-xl bg-inverted text-inverted-fg hover:opacity-90 font-semibold text-sm transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral"
          >
            Back to Guest Guide
          </Link>
          <div className="grid grid-cols-3 gap-2 text-xs font-semibold">
            <Link
              href="/stay"
              className="py-2.5 px-2 rounded-xl bg-soft-beige hover:bg-muted text-dark border border-border transition-colors"
            >
              Stays
            </Link>
            <Link
              href="/order-coffee"
              className="py-2.5 px-2 rounded-xl bg-soft-beige hover:bg-muted text-dark border border-border transition-colors"
            >
              Coffee
            </Link>
            <Link
              href="/rentals"
              className="py-2.5 px-2 rounded-xl bg-soft-beige hover:bg-muted text-dark border border-border transition-colors"
            >
              Rentals
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

