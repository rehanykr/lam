import React, { useEffect, useRef } from 'react';
import { Warehouse, Grid3x3, Users, ClipboardCheck, type LucideIcon } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { HOW_WE_WORK_STEPS } from '../utils/quoteLogic';

gsap.registerPlugin(ScrollTrigger);

/** Line icons shown in place of the 01–04 step numbers */
const STEP_ICONS: Record<string, LucideIcon> = {
  'Sloped roofs': Warehouse,
  'Flat roofs': Grid3x3,
  'Our people': Users,
  'Clear guidance on site': ClipboardCheck,
};

/**
 * SECTION 4: HOW WE WORK
 * Numbered editorial list (01 to 04) with thin dividers and scroll-reveal (staggered 0.08s).
 */
export const HowWeWorkSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sectionEl = sectionRef.current;
    if (!sectionEl) return;

    const items = sectionEl.querySelectorAll<HTMLElement>('.how-step-item');
    if (prefersReducedMotion) {
      gsap.set(items, { opacity: 1, y: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.set(items, { opacity: 0, y: 14, force3D: true });
      ScrollTrigger.create({
        trigger: sectionEl,
        start: 'top 85%',
        once: true,
        onEnter: () => {
          gsap.to(items, {
            opacity: 1,
            duration: 0.68,
            stagger: 0.05,
            ease: 'power1.out',
            overwrite: 'auto',
          });
          gsap.to(items, {
            y: 0,
            duration: 0.72,
            stagger: 0.05,
            ease: 'power2.out',
            force3D: true,
            overwrite: 'auto',
            clearProps: 'transform,willChange',
          });
        },
      });
    }, sectionEl);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="how-we-work"
      ref={sectionRef}
      aria-labelledby="how-we-work-heading"
      className="py-16 sm:py-24 bg-[#FFFFFF] border-b border-[#D9D2C5]"
    >
      <div className="max-w-[1200px] mx-auto px-[20px] sm:px-6 lg:px-8">
        <div className="w-full flex flex-col items-start text-left pb-8 sm:pb-10 border-b border-[#D9D2C5]">
          <span className="block text-[12px] uppercase tracking-[0.16em] font-semibold text-[#99193A] tabular-nums mb-3">
            How we work
          </span>
          <h2
            id="how-we-work-heading"
            className="font-display text-[clamp(1.85rem,3.4vw,3rem)] leading-[1.12] font-normal text-[#2B2724] text-balance"
          >
            Careful preparation, carried out entirely by our own team.
          </h2>
        </div>

        <ol className="divide-y divide-[#D9D2C5]">
          {HOW_WE_WORK_STEPS.map((step) => (
            <li
              key={step.number}
              className="how-step-item py-8 sm:py-10 last:pb-0 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-12 items-baseline"
            >
              <div className="lg:col-span-2">
                {(() => {
                  const StepIcon = STEP_ICONS[step.title] ?? ClipboardCheck;
                  return (
                    <StepIcon
                      aria-hidden="true"
                      size={28}
                      strokeWidth={1.5}
                      className="text-[#99193A] block shrink-0"
                    />
                  );
                })()}
              </div>
              <div className="lg:col-span-4">
                <h3 className="font-display text-[24px] sm:text-[28px] leading-[1.2] font-normal text-[#2B2724]">
                  {step.title}
                </h3>
              </div>
              <div className="lg:col-span-6">
                <p className="text-[16px] sm:text-[17px] leading-[1.7] text-[#2B2724] max-w-[56ch]">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};
