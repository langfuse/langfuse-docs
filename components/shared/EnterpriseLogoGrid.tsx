"use client";

import Image from "next/image";
import type { StaticImageData } from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import canvaLogo from "../home/img/canva.svg";
import circlebackLogo from "../home/img/circleback.svg";
import ciscoLogo from "../home/img/cisco.svg";
import expediaGroupLogo from "../home/img/expedia.svg";
import freeeLogo from "../home/img/freee.svg";
import huggingfaceLogo from "../home/img/huggingface.svg";
import intuitLogo from "../home/img/intuit.svg";
import khanacademyLogo from "../home/img/khan.svg";
import magicPatternsLogo from "../home/img/magic.svg";
import merckLogo from "../home/img/merck.svg";
import pigmentLogo from "../home/img/pigment.svg";
import rampLogo from "../home/img/ramp.svg";
import rocketMoneyLogo from "../home/img/rocket-money.svg";
import samsaraLogo from "../home/img/samsara.svg";
import sumupLogo from "../home/img/sumup.svg";
import tradeRepublicLogo from "../home/img/trade-republic.svg";
import {
  enterpriseLogoCompanies,
  type EnterpriseLogoCompany,
} from "@/lib/enterprise-logo-companies";
import { cn } from "@/lib/utils";
import { LinkBox } from "@/components/ui/link-box";
import { wordmarkDisplaySize } from "@/components/shared/wordmark";

const MARQUEE_DURATION_SEC = 40;
const LOGO_DISPLAY_HEIGHT = 56;

type CompanyLogo = EnterpriseLogoCompany & {
  logo: StaticImageData;
  /** Display height in px, for raster logos that aren't on the shared wordmark canvas. */
  displayHeight?: number;
};

/** A logo outside the shared enterprise list, such as a page's own customers. */
export type CustomLogo = {
  name: string;
  logo: StaticImageData;
  displayHeight: number;
};

const logosByName: Record<string, StaticImageData> = {
  Ramp: rampLogo,
  "Trade Republic": tradeRepublicLogo,
  Canva: canvaLogo,
  "Expedia Group": expediaGroupLogo,
  Pigment: pigmentLogo,
  "Khan Academy": khanacademyLogo,
  "Hugging Face": huggingfaceLogo,
  Intuit: intuitLogo,
  SumUp: sumupLogo,
  Circleback: circlebackLogo,
  Merck: merckLogo,
  Samsara: samsaraLogo,
  freee: freeeLogo,
  "Magic Patterns": magicPatternsLogo,
  Cisco: ciscoLogo,
  "Rocket Money": rocketMoneyLogo,
};

const companies: CompanyLogo[] = enterpriseLogoCompanies.map((company) => ({
  ...company,
  logo: logosByName[company.name],
}));

// Size correction per logo so a row reads as one size; heavy marks shrink, thin wordmarks grow.
const opticalScale: Record<string, number> = {
  Ramp: 1.1,
  Canva: 1.15,
  "Expedia Group": 0.95,
  Pigment: 0.95,
  "Khan Academy": 1.02,
  "Hugging Face": 0.88,
  Intuit: 1.15,
  SumUp: 0.95,
};

const LogoImage = ({
  logo,
  name,
  displayHeight,
  hoverable = true,
}: {
  logo: StaticImageData;
  name: string;
  displayHeight?: number;
  hoverable?: boolean;
}) => {
  const { width, height } = displayHeight
    ? {
        width: (logo.width * displayHeight) / logo.height,
        height: displayHeight,
      }
    : wordmarkDisplaySize(
        logo,
        LOGO_DISPLAY_HEIGHT * (opticalScale[name] ?? 1),
      );

  return (
    <Image
      src={logo}
      alt={`${name} logo`}
      width={logo.width}
      height={logo.height}
      unoptimized
      className={cn(
        "h-auto w-auto max-w-full",
        hoverable
          ? "hover:filter-[grayscale(1)_brightness(0)_contrast(1.15)] group-hover:filter-[grayscale(1)_brightness(0)_contrast(1.15)] transition-[filter] duration-200"
          : "",
      )}
      style={{ height, width }}
    />
  );
};

const visibleCompanies = companies.filter((c) => !c.hidden);

function LogoMarqueeItems({
  companies: items,
  duplicate = false,
}: {
  companies: CompanyLogo[];
  duplicate?: boolean;
}) {
  return (
    <div className="flex items-center gap-8 pr-8">
      {items.map((company) => {
        const hasStory = Boolean(company.customerStoryPath);
        return (
          <div
            key={company.name}
            className="shrink-0 flex items-center justify-center !p-0"
            aria-hidden={duplicate || undefined}
            aria-label={
              hasStory
                ? `Read ${company.name} user story`
                : `${company.name} uses Langfuse`
            }
          >
            <LogoImage
              hoverable={false}
              logo={company.logo}
              name={company.name}
              displayHeight={company.displayHeight}
            />
          </div>
        );
      })}
    </div>
  );
}

interface EnterpriseLogoGridProps {
  className?: string;
  small?: boolean;
  /** When set, only these company names are shown, in this order. */
  names?: readonly string[];
  /** Hides the "Read story" tag on logos that link to a customer story. */
  hideStoryTags?: boolean;
  /** Shows these logos instead of the shared enterprise list. */
  logos?: readonly CustomLogo[];
}

export const EnterpriseLogoGrid = ({
  className = "",
  small = false,
  names,
  hideStoryTags = false,
  logos,
}: EnterpriseLogoGridProps) => {
  const shouldReduceMotion = useReducedMotion();
  const selectedCompanies: CompanyLogo[] = logos
    ? [...logos]
    : names
      ? names
          .map((name) => companies.find((company) => company.name === name))
          .filter((company): company is CompanyLogo => Boolean(company))
      : visibleCompanies;

  return (
    <>
      {/* Mobile: scrolling marquee or static scroll fallback */}
      {shouldReduceMotion ? (
        <div
          className={cn(
            "sm:hidden overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            className,
          )}
          aria-label="Enterprise customers using Langfuse"
        >
          <div className="flex items-center w-max py-2">
            <LogoMarqueeItems companies={selectedCompanies} />
          </div>
        </div>
      ) : (
        <div
          className={cn(
            "sm:hidden overflow-hidden w-full mask-[linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]",
            className,
          )}
          aria-label="Enterprise customers using Langfuse"
        >
          <motion.div
            className="flex items-center w-max py-2"
            animate={{ x: ["0%", "-50%"] }}
            transition={{
              duration: MARQUEE_DURATION_SEC,
              repeat: Infinity,
              ease: "linear",
            }}
          >
            <LogoMarqueeItems companies={selectedCompanies} />
            <LogoMarqueeItems companies={selectedCompanies} duplicate />
          </motion.div>
        </div>
      )}

      {/* Desktop: grid layout */}
      <div
        className={cn(
          "hidden sm:grid sm:grid-cols-6 px-2 py-2",
          small && "sm:grid-cols-3",
          selectedCompanies.length <= 4 && "sm:grid-cols-4",
          className,
        )}
        role="grid"
        aria-label="Enterprise customers using Langfuse"
      >
        {selectedCompanies.map((company) => {
          const hasStory = Boolean(company.customerStoryPath);

          return (
            <LinkBox
              key={company.name}
              href={company.customerStoryPath}
              className="-mr-px -mb-px relative flex h-14 items-center justify-center !p-0"
              aria-label={
                hasStory
                  ? `Read ${company.name} user story`
                  : `${company.name} uses Langfuse`
              }
              role="gridcell"
            >
              {hasStory && !hideStoryTags && (
                <div className="absolute inset-x-0 bottom-0 flex justify-center pointer-events-none">
                  <div
                    className={cn(
                      "tooltip-label z-50 inline-flex h-[12px] items-center justify-center gap-[3px] overflow-hidden rounded-none border-0 bg-primary/10 px-1 py-0.5 font-mono text-[10px] leading-none text-primary-foreground shadow-none outline-hidden group-hover:bg-primary transition",
                    )}
                  >
                    Read story
                  </div>
                </div>
              )}
              <LogoImage
                logo={company.logo}
                name={company.name}
                displayHeight={company.displayHeight}
              />
            </LinkBox>
          );
        })}
      </div>
    </>
  );
};
