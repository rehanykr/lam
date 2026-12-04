import React from 'react';
import { Warehouse, Grid3x3, Users, ClipboardCheck, type LucideIcon } from 'lucide-react';
import { HOW_WE_WORK_STEPS } from '../utils/quoteLogic';

/** Line icons shown in place of the 01–04 step numbers */
const STEP_ICONS: Record<string, LucideIcon> = {
  'Sloped roofs': Warehouse,
  'Flat roofs': Grid3x3,
  'Our people': Users,
  'Clear guidance on site': ClipboardCheck,
};

/**
 * SECTION 4: HOW WE WORK
 * Editorial list with icons and thin dividers; steps reveal once with a 60ms stagger (data-reveal-group).
 */
export const HowWeWorkSection: React.FC = () => {
  return (
    <section
      id="how-we-work"
      aria-labelledby="how-we-work-heading"
      className="py-16 sm:py-24 bg-[#FFFFFF] border-b border-[#D9D2C5]"
    >
      <div className="max-w-[1200px] mx-auto px-[20px] sm:px-6 lg:px-8">
        <div data-reveal className="w-full flex flex-col items-start text-left pb-8 sm:pb-10 border-b border-[#D9D2C5]">
          <span className="block text-[12px] uppercase tracking-[0.16em] font-semibold text-brand-maroon tabular-nums mb-3">
            How we work
          </span>
          <h2
            id="how-we-work-heading"
            className="font-display text-[clamp(1.85rem,3.4vw,3rem)] leading-[1.12] font-normal text-[#2B2724] text-balance"
          >
            Careful preparation, carried out entirely by our own team.
          </h2>
        </div>

        <ol data-reveal-group className="divide-y divide-[#D9D2C5]">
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
                      className="text-brand-maroon block shrink-0"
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
