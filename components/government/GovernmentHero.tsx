"use client";

import Image from "next/image";
import { useRef } from "react";
import { BLEED, useSidebarSeam } from "@/components/gateway/GatewayHero";
import heroStyles from "@/components/gateway/GatewayHero.module.css";
import { GatewayMoire } from "@/components/gateway/GatewayMoire";
import { EnterpriseLogoGrid } from "@/components/shared/EnterpriseLogoGrid";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { customerLogos, DOCS_HREF, START_FREE_HREF } from "./content";

// "langfuse for Government" lockup with the self-hosted tag.
// The SVG files are 5317 x 527.
function GovernmentLockup() {
  return (
    <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
      <Image
        src="/images/government/langfuse-for-government.svg"
        alt="Langfuse for Government"
        width={252}
        height={25}
        priority
        className="h-[22px] w-auto dark:hidden sm:h-[25px]"
      />
      <Image
        src="/images/government/langfuse-for-government-white.svg"
        alt="Langfuse for Government"
        width={252}
        height={25}
        priority
        className="hidden h-[22px] w-auto dark:block sm:h-[25px]"
      />
      <span className="border border-line-structure bg-surface-1 px-1.5 py-1 font-mono text-[11px] leading-none text-text-secondary">
        Self-hosted
      </span>
    </p>
  );
}

function HeroCopy() {
  return (
    <>
      <GovernmentLockup />
      <h2
        id="govern-your-ai"
        data-toc-title="Langfuse for Government"
        // The offset is taller than the page above the heading, so its "On this page" link returns to the top.
        className="mt-4 max-w-[16ch] scroll-mt-[100vh] text-balance text-[40px] leading-[1.04] tracking-[-0.02em] text-text-primary sm:text-[60px]"
      >
        Govern your AI{" "}
        <span className="-mx-1.5 bg-surface-cta-primary box-decoration-clone px-1.5">
          inside your walls
        </span>
        .
      </h2>
      <p className="mt-4 max-w-[46ch] text-[18px] leading-[1.4] text-text-secondary">
        State-of-the-art AI engineering platform that fits your security needs.
        Fully air-gapped, on FIPS validated cryptographic modules.
      </p>
      <div className="-mx-1 -mb-1 mt-6 flex flex-wrap gap-3">
        <Button
          href={START_FREE_HREF}
          size="default"
          shortcutKey="s"
          className="w-auto"
          wrapperClassName="w-fit"
        >
          Start free
        </Button>
        <Button
          href={DOCS_HREF}
          variant="secondary"
          size="default"
          shortcutKey="d"
          className="w-auto"
          wrapperClassName="w-fit"
        >
          Read the docs
        </Button>
      </div>
    </>
  );
}

/** Full-bleed hero in the /gateway design: the copy over the line field. */
export function GovernmentHero() {
  const heroRef = useRef<HTMLElement>(null);
  useSidebarSeam(heroRef);

  return (
    <section
      ref={heroRef}
      data-use-case-section="hero"
      className={cn(
        "@container relative h-[560px] overflow-hidden",
        heroStyles.hero,
        BLEED,
      )}
    >
      <GatewayMoire
        pointerScopeRef={heroRef}
        className={heroStyles.fadeAroundCopy}
      />
      <div
        className={cn(
          "relative flex h-full flex-col items-start justify-center",
          heroStyles.copy,
        )}
      >
        <HeroCopy />
      </div>
    </section>
  );
}

/** Logo band under the hero, like the /gateway one; its lines run to the page edges. */
export function GovernmentHeroLogos() {
  return (
    <section
      data-use-case-section="logos"
      className="not-prose -mx-4 border-y border-line-structure px-6 py-2 sm:-mx-6 sm:px-8 md:-mx-8 md:px-10"
    >
      <div className="mx-auto xl:max-w-[840px]">
        <EnterpriseLogoGrid
          logos={customerLogos}
          className="sm:grid-cols-3 md:grid-cols-5 xl:grid-flow-col xl:auto-cols-max xl:grid-cols-none xl:justify-between xl:px-0"
          hideStoryTags
        />
      </div>
    </section>
  );
}
