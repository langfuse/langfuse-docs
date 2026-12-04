"use client";

import Image from "next/image";
import { useRef } from "react";
import { BLEED, useSidebarSeam } from "@/components/gateway/GatewayHero";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChladniField } from "./ChladniField";
import { customerNames, DOCS_HREF, START_FREE_HREF } from "./content";
import styles from "./Government.module.css";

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

/** Full-bleed hero: the copy over the Chladni particle field. */
export function GovernmentHero() {
  const heroRef = useRef<HTMLElement>(null);
  useSidebarSeam(heroRef);

  return (
    <section
      ref={heroRef}
      data-use-case-section="hero"
      className={cn(
        "@container relative h-[560px] overflow-hidden",
        styles.hero,
        BLEED,
      )}
    >
      <ChladniField
        pointerScopeRef={heroRef}
        className={styles.fadeAroundCopy}
      />
      <div
        className={cn(
          "relative flex h-full flex-col items-start justify-center",
          styles.copy,
        )}
      >
        <HeroCopy />
      </div>
    </section>
  );
}

/**
 * Customer band under the hero; its lines run to the page edges. The names are
 * set as text until cleared logo files are in the repo.
 */
export function GovernmentHeroLogos() {
  return (
    <section
      data-use-case-section="logos"
      aria-label="Public sector teams using Langfuse"
      className="not-prose -mx-4 border-y border-line-structure px-6 py-6 sm:-mx-6 sm:px-8 md:-mx-8 md:px-10"
    >
      <ul className="mx-auto grid grid-cols-2 items-center gap-x-6 gap-y-4 text-[15px] leading-[1.2] text-text-tertiary sm:flex sm:flex-wrap sm:justify-between xl:max-w-[840px]">
        {customerNames.map((name) => (
          <li key={name} className="font-analog sm:max-w-[200px]">
            {name}
          </li>
        ))}
      </ul>
    </section>
  );
}
