import React, { useState, useRef } from 'react';
import { gsap, ScrollTrigger, useGSAP, DUR, EASE, EASE_IN, d } from '../animation/gsap';
import {
  OFFICES_DATA,
  PHONE_DISPLAY,
  PHONE_E164,
  EMAIL_ADDRESS,
  EMAIL_HREF,
  WHATSAPP_DIRECT_URL,
  LEGAL_BUSINESS_NAME,
  REGISTERED_ADDRESS,
  GST_NUMBER,
} from '../utils/quoteLogic';
import { LogoSlot } from './LogoSlot';

interface FooterProps {
  onOpenQuote: (e?: React.MouseEvent<HTMLElement>) => void;
  onNavigatePrivacy: () => void;
  privacyOpen?: boolean;
  onTogglePrivacy?: () => void;
}

const PRIVACY_ITEMS = [
  'What we collect: property type, roof type, material interest, area, pincode and name, only when you use the quote form.',
  'Why: only to prepare your quote.',
  'How it is shared: you send it yourself on WhatsApp. This website does not store your details.',
  'Your choices: to correct or delete anything you shared, call or WhatsApp +917306156061.',
  `Contact: ${EMAIL_ADDRESS}`,
];

/**
 * SECTION 8: FOOTER (maroon background --brand-maroon)
 */
export const Footer: React.FC<FooterProps> = ({
  onOpenQuote,
  onNavigatePrivacy,
  privacyOpen: controlledPrivacyOpen,
  onTogglePrivacy,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledPrivacyOpen !== undefined ? controlledPrivacyOpen : internalOpen;
  const panelRef = useRef<HTMLDivElement>(null);
  const chevronRef = useRef<SVGSVGElement>(null);
  const firstRunRef = useRef(true);

  const handleToggle = () => {
    if (onTogglePrivacy) {
      onTogglePrivacy();
    } else {
      setInternalOpen((prev) => !prev);
    }
  };

  // Privacy disclosure: one timeline opens or closes the panel and turns the chevron
  useGSAP(
    () => {
      const panel = panelRef.current;
      const chevron = chevronRef.current;
      if (!panel || !chevron) return;
      // Open 0.3s power3.out, close 0.15s power2.in (height is the measured-accordion exception)
      const duration = firstRunRef.current ? 0 : d(isOpen ? DUR.base : DUR.fast);
      firstRunRef.current = false;
      const tl = gsap.timeline({
        defaults: { ease: isOpen ? EASE : EASE_IN, duration, overwrite: 'auto' },
        onComplete: () => ScrollTrigger.refresh(),
      });
      tl.to(chevron, { rotation: isOpen ? 180 : 0 }, 0);
      if (isOpen) {
        tl.set(panel, { visibility: 'visible' }, 0)
          .to(panel, { height: 'auto', opacity: 1 }, 0);
      } else {
        tl.to(panel, { height: 0, opacity: 0 }, 0).set(panel, { visibility: 'hidden' });
      }
    },
    { dependencies: [isOpen] }
  );

  return (
    <footer className="bg-brand-maroon text-[#FFFFFF] pt-16 sm:pt-20 pb-24 sm:pb-20 overflow-hidden">
      <div className="max-w-[1200px] mx-auto px-[20px] sm:px-6 lg:px-8">
        {/* Top Row: Logo Slot + Primary Call / WhatsApp / Quote Actions */}
        <div className="pb-14 sm:pb-16 border-b border-[#FFFFFF]/20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-5">
            <LogoSlot variant="footer" />
            <p className="text-[17px] text-[#FFFFFF]/90 max-w-[38ch] leading-[1.6]">
              Serving most of South India.
            </p>
          </div>

          <div className="lg:col-span-7 flex flex-col sm:flex-row sm:items-center lg:justify-end gap-4 sm:gap-6">
            <a
              href={`tel:${PHONE_E164}`}
              aria-label={`Call Lamdec Roofings on ${PHONE_DISPLAY}`}
              className="min-h-[48px] px-6 py-3 rounded-[16px] bg-[#FFFFFF] text-brand-maroon hover:bg-[#EFECE6] shadow-[0_8px_32px_rgba(43,39,36,0.10)] font-display text-[20px] sm:text-[22px] flex items-center justify-center transition-colors duration-300 ease-out whitespace-nowrap pointer-events-auto select-text"
            >
              <span>
                Call <span className="select-text tabular-nums">{PHONE_DISPLAY}</span>
              </span>
            </a>

            <a
              href={WHATSAPP_DIRECT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="quote-cta-btn min-h-[48px] sm:min-h-0 sm:h-[40px] px-5 rounded-full bg-brand-maroon hover:bg-brand-maroon-dark border border-[#FFFFFF]/55 text-[#FFFFFF] font-body text-[15px] font-medium leading-none inline-flex items-center justify-center text-center cursor-pointer whitespace-nowrap pointer-events-auto"
            >
              WhatsApp
            </a>

            <button
              type="button"
              onClick={(e) => onOpenQuote(e)}
              className="quote-cta-btn min-h-[48px] sm:min-h-0 sm:h-[40px] px-5 rounded-full bg-brand-maroon hover:bg-brand-maroon-dark border border-[#FFFFFF]/55 text-[#FFFFFF] font-body text-[15px] font-medium leading-none inline-flex items-center justify-center text-center cursor-pointer whitespace-nowrap"
            >
              Get a Quote
            </button>
          </div>
        </div>

        {/* Middle Row: Both Offices */}
        <div className="py-14 sm:py-16 border-b border-[#FFFFFF]/20 grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">
          {OFFICES_DATA.map((office) => (
            <div key={office.id} className="space-y-2">
              <span className="text-[11px] uppercase tracking-[0.16em] text-[#D9D2C5] block">
                {office.city} Office
              </span>
              <h3 className="font-display text-[22px] sm:text-[24px] font-normal text-[#FFFFFF]">
                {office.officeName}
              </h3>
              <p className="text-[15px] text-[#FFFFFF]/85 leading-[1.6]">
                {office.address}
              </p>
              <p className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                <a
                  href={office.phoneHref}
                  aria-label={`Call ${office.officeName} on ${office.phoneDisplay}`}
                  className="min-h-[48px] inline-flex items-center text-[14px] text-[#D9D2C5] hover:text-[#FFFFFF] underline underline-offset-4 transition-colors duration-300 ease-out tabular-nums pointer-events-auto select-text"
                >
                  Call {office.phoneDisplay}
                </a>
                <a
                  href={EMAIL_HREF}
                  className="min-h-[48px] inline-flex items-center text-[14px] text-[#D9D2C5] hover:text-[#FFFFFF] underline underline-offset-4 transition-colors duration-300 ease-out pointer-events-auto"
                >
                  {EMAIL_ADDRESS}
                </a>
              </p>
            </div>
          ))}
        </div>

        {/* Legal Block */}
        <div className="py-10 border-b border-[#FFFFFF]/20 grid grid-cols-1 lg:grid-cols-12 gap-6 text-[13px] text-[#FFFFFF]/85 leading-[1.65]">
          <div className="lg:col-span-9 space-y-1.5">
            <p>
              <strong className="text-[#FFFFFF]">Legal business name:</strong> {LEGAL_BUSINESS_NAME}
            </p>
            <p>
              <strong className="text-[#FFFFFF]">Registered address:</strong> {REGISTERED_ADDRESS}
            </p>
            <p>
              <strong className="text-[#FFFFFF]">GST number:</strong> {GST_NUMBER}
            </p>
          </div>

          <div className="lg:col-span-3 flex lg:justify-end items-start">
            <a
              href="#privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePrivacy();
              }}
              className="min-h-[48px] inline-flex items-center text-[14px] font-semibold text-[#FFFFFF] underline underline-offset-4 hover:text-[#D9D2C5] transition-colors duration-300 ease-out"
            >
              Privacy Policy
            </a>
          </div>
        </div>

        {/* Privacy Notice Disclosure (above copyright line, closed by default) */}
        <div id="privacy" className="pt-8 pb-2">
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls="footer-privacy-panel"
            onClick={handleToggle}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-between sm:justify-start gap-2 font-body text-[12px] font-normal text-[#FFFFFF]/70 hover:text-[#FFFFFF] focus:text-[#FFFFFF] focus-visible:text-[#FFFFFF] focus-visible:!outline-2 focus-visible:!outline-offset-4 focus-visible:!outline-[#FFFFFF] bg-transparent border-0 p-0 cursor-pointer transition-colors duration-300 ease-out motion-reduce:transition-none"
          >
            <span>Privacy Notice</span>
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              ref={chevronRef}
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                d="M2.5 4.5L6 8L9.5 4.5"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <div
            id="footer-privacy-panel"
            role="region"
            aria-label="Privacy Notice"
            aria-hidden={!isOpen}
            ref={panelRef}
            style={{ height: 0, opacity: 0, visibility: 'hidden' }}
            className="overflow-hidden"
          >
            <ul
              className="glass-footer-privacy mt-1.5 mb-1.5 px-4 py-1.5 rounded-[16px] font-body text-[12px] font-normal text-[#FFFFFF]/90 divide-y divide-[#FFFFFF]/20"
            >
              {PRIVACY_ITEMS.map((item) => (
                <li key={item} className="py-2.5 leading-[1.6]">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Copyright line */}
        <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[13px] text-[#D9D2C5]">
          <p>&copy; {new Date().getFullYear()} Lamdec Roofings. All rights reserved.</p>
          <p>Malappuram &amp; Nadapuram, Kerala.</p>
        </div>
      </div>
    </footer>
  );
};
