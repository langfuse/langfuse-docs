"use client";

import Image from "next/image";
import { useRef } from "react";
import { GatewayMoire } from "@/components/gateway/GatewayMoire";
import { HERO_BLEED, useSidebarSeam } from "@/components/gateway/GatewayHero";
import heroStyles from "@/components/gateway/GatewayHero.module.css";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { proofPoints, SALES_HREF } from "./content";

// Hero and proof band for /government, in the /gateway hero design.
// Keep the copy in sync with md-override/government.md.

/** "langfuse for Government" lockup above the headline, with the edition tag. */
function GovernmentLockup() {
  return (
    <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
      <span className="flex items-end gap-2">
        {/* The wordmark file is 2255 x 527. */}
        <Image
          src="/langfuse_logo.svg"
          alt="Langfuse"
          width={107}
          height={25}
          priority
          className="h-[22px] w-auto dark:hidden sm:h-[25px]"
        />
        <Image
          src="/langfuse_logo_white.svg"
          alt="Langfuse"
          width={107}
          height={25}
          priority
          className="hidden h-[22px] w-auto dark:block sm:h-[25px]"
        />
        <span className="font-analog text-[21px] leading-[1] text-text-primary sm:text-[24px]">
          for Government
        </span>
      </span>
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
        id="langfuse-for-government"
        data-toc-title="Langfuse for Government"
        // The offset is taller than the page above the heading, so its "On this page" link returns to the top.
        className="mt-4 scroll-mt-[100vh] text-balance text-[40px] leading-[1.02] tracking-[-0.02em] text-text-primary sm:text-[60px]"
      >
        Govern every AI agent,{" "}
        <span className="-mx-1.5 bg-surface-cta-primary box-decoration-clone px-1.5">
          inside your boundary
        </span>
      </h2>
      <p className="mt-4 max-w-[52ch] text-[18px] leading-[1.4] text-text-secondary">
        The open source LLM engineering platform, in a Government edition that
        runs fully air-gapped on FIPS 140-3 validated cryptography, Iron Bank
        base images and ClickHouse Government.
      </p>
      <div className="-mx-1 -mb-1 mt-6 flex flex-wrap gap-3">
        <Button
          href={SALES_HREF}
          size="default"
          shortcutKey="t"
          className="w-auto"
          wrapperClassName="w-fit"
        >
          Talk to us
        </Button>
        <Button
          href="/self-hosting/configuration/hardening#hardening-for-government"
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

/** Full-bleed hero above the page panel: the line field behind the copy. */
export function GovernmentHero() {
  const heroRef = useRef<HTMLElement>(null);
  useSidebarSeam(heroRef);

  return (
    <section
      ref={heroRef}
      data-use-case-section="hero"
      className={cn(
        "relative h-[560px] overflow-hidden",
        heroStyles.hero,
        HERO_BLEED,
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

/** Proof band under the hero; its lines run to the page edges. */
export function GovernmentProofBand() {
  return (
    <section
      data-use-case-section="proof"
      className="not-prose -mx-4 border-y border-line-structure px-6 sm:-mx-6 sm:px-8 md:-mx-8 md:px-10"
    >
      <ul className="mx-auto grid grid-cols-2 xl:max-w-[840px] sm:grid-cols-4">
        {proofPoints.map((point) => (
          <li key={point.value} className="flex flex-col gap-1 px-2 py-5">
            <span className="font-analog text-[22px] leading-none text-text-primary">
              {point.value}
            </span>
            <span className="text-[13px] leading-snug text-text-tertiary">
              {point.label}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
