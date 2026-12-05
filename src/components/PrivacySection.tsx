import React from 'react';
import {
  PHONE_DISPLAY,
  PHONE_E164,
  EMAIL_ADDRESS,
  EMAIL_HREF,
  LEGAL_BUSINESS_NAME,
} from '../utils/quoteLogic';

interface PrivacySectionProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * PRIVACY PAGE / SECTION (simple, plain language, India DPDP Act-friendly):
 * - What the quote wizard collects (property details, area, pincode, name)
 * - That it is used only to prepare a quote and is sent by the customer via WhatsApp
 * - That the website itself does not store the data
 * - How to request correction or deletion by contacting us on +917306156061
 * - Placeholder for a contact email and grievance contact.
 */
export const PrivacySection: React.FC<PrivacySectionProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-text-main/55 p-4 sm:p-6 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        id="privacy"
        role="dialog"
        aria-modal="true"
        aria-labelledby="privacy-heading"
        className="w-full max-w-[960px] max-h-[90vh] overflow-y-auto rounded-[6px] bg-warm-stone-subtle border border-warm-stone p-6 sm:p-10"
      >
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 pb-6 border-b border-warm-stone">
          <div>
            <span className="block text-[12px] uppercase tracking-[0.16em] font-semibold text-text-muted mb-2">
              Privacy Notice &middot; India DPDP Act Friendly
            </span>
            <h2
              id="privacy-heading"
              className="font-display text-[clamp(1.5rem,2.5vw,2.2rem)] leading-[1.15] font-normal text-text-main"
            >
              Plain-language privacy notice.
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="self-start sm:self-auto min-h-[44px] px-4 py-2 rounded-[4px] border border-[#C8BFB0] bg-white text-[13px] font-medium text-text-main hover:border-brand-maroon cursor-pointer"
          >
            Close
          </button>
        </div>

        <div className="pt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 text-[15px] sm:text-[16px] leading-[1.7] text-text-main">
          <div className="lg:col-span-6 space-y-5">
            <div>
              <h3 className="font-display text-[20px] font-normal text-text-main mb-1.5">
                1. What the quote wizard collects
              </h3>
              <p className="text-text-muted">
                When you use our Quote Wizard, you enter your property type (House, Commercial, or Industrial),
                roof type (Sloped, Flat, or Not sure), material interest, approximate roof area in sq ft,
                6-digit property pincode, and your name.
              </p>
            </div>

            <div>
              <h3 className="font-display text-[20px] font-normal text-text-main mb-1.5">
                2. No website storage
              </h3>
              <p className="text-text-muted">
                This website does not store, log, or transmit your quote answers to any web server or database.
                The information stays in your browser only while you fill out the steps and is formatted into a
                WhatsApp message that you choose to send from your own device.
              </p>
            </div>

            <div>
              <h3 className="font-display text-[20px] font-normal text-text-main mb-1.5">
                3. How we use your information
              </h3>
              <p className="text-text-muted">
                Once you send us the message on WhatsApp or call us, Lamdec Roofings uses your details solely to
                prepare your roofing quote, arrange an on-site visit by an area team leader if requested, and
                communicate with you regarding your project.
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5 lg:border-l lg:border-warm-stone lg:pl-10">
            <div>
              <h3 className="font-display text-[20px] font-normal text-text-main mb-1.5">
                4. Correction, withdrawal, or deletion (India DPDP Act rights)
              </h3>
              <p className="text-text-muted">
                In accordance with the Digital Personal Data Protection Act (DPDP Act), India, you may request
                access to, correction of, or deletion of the contact and project details you have shared with us on
                WhatsApp or by phone at any time. Simply call or WhatsApp us on{' '}
                <a
                  href={`tel:${PHONE_E164}`}
                  className="font-semibold text-brand-maroon underline underline-offset-4 tabular-nums"
                >
                  {PHONE_DISPLAY}
                </a>
                .
              </p>
            </div>

            <div className="p-5 rounded-[4px] bg-white border border-warm-stone space-y-2 text-[14px]">
              <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-text-muted">
                Data Fiduciary &amp; Grievance Contact
              </p>
              <p>
                <strong>Legal Entity:</strong> {LEGAL_BUSINESS_NAME}
              </p>
              <p>
                <strong>Privacy Contact Email:</strong>{' '}
                <a href={EMAIL_HREF} className="text-brand-maroon font-semibold underline underline-offset-4">
                  {EMAIL_ADDRESS}
                </a>
              </p>
              <p>
                <strong>Grievance Officer Contact:</strong> PLACEHOLDER: Grievance Officer Name &amp; Contact Details to be added
              </p>
              <p>
                <strong>Telephone / WhatsApp:</strong>{' '}
                <a href={`tel:${PHONE_E164}`} className="text-brand-maroon font-semibold tabular-nums">
                  {PHONE_DISPLAY}
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
