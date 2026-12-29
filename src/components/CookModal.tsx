"use client";

import Modal from "@/components/ui/Modal";
import { ButtonLink, IconButton } from "@/components/ui/Button";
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
    "Hi Prasad, we're staying at Milan Farm Stay and would like to order a meal."
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabelledBy="cook-modal-title"
      maxWidthClass="max-w-sm"
      className="p-6 md:p-8"
    >
      <IconButton
        onClick={onClose}
        aria-label="Close"
        tone="subtle"
        size="md"
        className="absolute top-4 right-4"
      >
        <i className="ph-bold ph-x" aria-hidden="true" />
      </IconButton>
      <div className="w-12 h-12 bg-accent-soft text-airbnb-coral rounded-full flex items-center justify-center text-2xl mb-4">
        <i className="ph-fill ph-cooking-pot" aria-hidden="true" />
      </div>
      <h3 id="cook-modal-title" className="font-serif text-2xl font-semibold text-dark mb-2">
        Pre-order Meals
      </h3>
      <p className="text-text-secondary text-sm mb-6 leading-relaxed">
        Lunch and dinner are cooked fresh to order, so please reach out a few hours ahead. Payment goes{" "}
        <strong className="text-airbnb-coral font-bold">directly to Prasad</strong>.
      </p>
      <div className="flex flex-col gap-3 w-full">
        <div className="grid grid-cols-2 gap-3">
          <ButtonLink
            href={`tel:${CONTACTS.prasadFood.mobileE164}`}
            variant="dark"
            onClick={onClose}
            leftIcon={<i className="ph-fill ph-device-mobile text-lg" aria-hidden="true" />}
          >
            Mobile
          </ButtonLink>
          <ButtonLink
            href={`tel:${CONTACTS.prasadFood.homeE164}`}
            variant="dark"
            onClick={onClose}
            leftIcon={<i className="ph-fill ph-phone text-lg" aria-hidden="true" />}
          >
            Home
          </ButtonLink>
        </div>
        <ButtonLink
          href={whatsappHref}
          variant="whatsapp"
          fullWidth
          onClick={onClose}
          leftIcon={<i className="ph-fill ph-whatsapp-logo text-xl" aria-hidden="true" />}
        >
          Chat on WhatsApp
        </ButtonLink>
      </div>
    </Modal>
  );
}
