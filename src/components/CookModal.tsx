"use client";

import Modal from "@/components/ui/Modal";
import { CONTACTS } from "@/config/site";
import { buildWhatsAppUrl } from "@/utils/browser";

export default function CookModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const whatsappHref = buildWhatsAppUrl(
    CONTACTS.prasadFood.whatsappNumber,
    "Hi Prasad, we are staying at Milan Farm Stay and would like to pre-order meals."
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabelledBy="cook-modal-title"
      maxWidthClass="max-w-sm"
      className="p-6 md:p-8"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-soft-beige text-dark hover:bg-muted transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral"
      >
        <i className="ph-bold ph-x" aria-hidden="true" />
      </button>
      <div className="w-12 h-12 bg-accent-soft text-airbnb-coral rounded-full flex items-center justify-center text-2xl mb-4">
        <i className="ph-fill ph-cooking-pot" aria-hidden="true" />
      </div>
      <h3 id="cook-modal-title" className="font-serif text-2xl font-semibold text-dark mb-2">
        Pre-order Meals
      </h3>
      <p className="text-text-secondary text-sm mb-6 leading-relaxed">
        Please note that lunch and dinner require prior notice as meals are freshly prepared and are{" "}
        <strong className="text-airbnb-coral font-bold">payable directly to vendor</strong>
      </p>
      <div className="flex flex-col gap-3 w-full">
        <div className="grid grid-cols-2 gap-3">
          <a
            href={`tel:${CONTACTS.prasadFood.mobileE164}`}
            onClick={onClose}
            className="flex items-center justify-center gap-2 py-3 bg-inverted text-inverted-fg rounded-xl font-semibold transition-transform hover:-translate-y-0.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral"
          >
            <i className="ph-fill ph-device-mobile text-lg" aria-hidden="true" /> Mobile
          </a>
          <a
            href={`tel:${CONTACTS.prasadFood.homeE164}`}
            onClick={onClose}
            className="flex items-center justify-center gap-2 py-3 bg-inverted text-inverted-fg rounded-xl font-semibold transition-transform hover:-translate-y-0.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral"
          >
            <i className="ph-fill ph-phone text-lg" aria-hidden="true" /> Home
          </a>
        </div>
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onClose}
          className="w-full flex items-center justify-center gap-2 py-3.5 bg-whatsapp hover:bg-whatsapp-hover text-white rounded-xl font-semibold transition-all hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
        >
          <i className="ph-fill ph-whatsapp-logo text-xl" aria-hidden="true" /> Chat on WhatsApp
        </a>
      </div>
    </Modal>
  );
}
