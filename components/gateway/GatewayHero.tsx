"use client";

import { useEffect, useRef, type RefObject } from "react";
import { customerLogoNames } from "@/components/gateway/content";
import { EnterpriseLogoGrid } from "@/components/shared/EnterpriseLogoGrid";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { GatewayMoire } from "./GatewayMoire";
import { GatewayLockup } from "./GatewayLockup";
import styles from "./GatewayHero.module.css";

function HeroCopy() {
  return (
    <>
      <GatewayLockup />
      <h2
        id="control-ai-usage"
        data-toc-title="Langfuse AI Gateway"
        // The offset is taller than the page above the heading, so its "On this page" link returns to the top.
        className="mt-4 scroll-mt-[100vh] text-balance text-[40px] leading-[1.02] tracking-[-0.02em] text-text-primary sm:text-[60px]"
      >
        <span className="-mx-1.5 bg-surface-cta-primary box-decoration-clone px-1.5">
          Control
        </span>{" "}
        all AI usage
      </h2>
      <p className="mt-4 max-w-[52ch] text-[18px] leading-[1.4] text-text-secondary">
        AI now runs in every team and across applications. Govern your AI
        traffic centrally, with every call traced in Langfuse.
      </p>
      <div className="-mx-1 -mb-1 mt-6 flex flex-wrap gap-3">
        <Button
          href="/cloud"
          size="default"
          shortcutKey="s"
          className="w-auto"
          wrapperClassName="w-fit"
        >
          Get started for free
        </Button>
        <Button
          href="/self-hosting/configuration/ai-gateway"
          aria-label="Self-host"
          variant="secondary"
          size="default"
          className="w-auto"
          wrapperClassName="w-fit"
        >
          Self-host
        </Button>
      </div>
    </>
  );
}

// How far the hero may grow or shrink to end on a sidebar line.
const SEAM_REACH = 24;

/**
 * Ends the hero on the nearest edge between two left sidebar panels, so the
 * logo band's top line continues that line when the page is at the top.
 */
export function useSidebarSeam(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const hero = ref.current;
    if (!hero) return;
    const align = () => {
      hero.style.height = "";
      const { left, height } = hero.getBoundingClientRect();
      // Measured from the sidebar's own top, so page scroll does not matter.
      const offsets = Array.from(document.querySelectorAll("aside nav > *"))
        .map((panel) => {
          const aside = panel.closest("aside")!.getBoundingClientRect();
          const nav = panel.parentElement!;
          const { bottom, width } = panel.getBoundingClientRect();
          if (width === 0 || aside.right > left + 1) return Infinity;
          // Each panel wrapper draws its line as its bottom pixel.
          // Not rounded: the sidebar's lines sit on fractions of a pixel.
          return bottom - 1 - aside.top + nav.scrollTop - height;
        })
        .filter((offset) => Math.abs(offset) <= SEAM_REACH)
        .sort((a, b) => Math.abs(a) - Math.abs(b));
      if (offsets.length) hero.style.height = `${height + offsets[0]}px`;
    };
    align();
    window.addEventListener("resize", align);
    return () => window.removeEventListener("resize", align);
  }, [ref]);
}

// Cancels the page column padding so the hero runs edge to edge under the nav.
export const HERO_BLEED = "not-prose -mx-4 -mt-4 sm:-mx-6 md:-mx-8 md:-mt-8";

/** Full-bleed hero above the page panel: the line field behind the copy. */
export function GatewayHero() {
  const heroRef = useRef<HTMLElement>(null);
  useSidebarSeam(heroRef);

  return (
    <section
      ref={heroRef}
      data-use-case-section="hero"
      className={cn(
        "relative h-[560px] overflow-hidden",
        styles.hero,
        HERO_BLEED,
      )}
    >
      <GatewayMoire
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

/** Logo band under the hero; its lines run to the page edges. */
export function GatewayHeroLogos() {
  return (
    <section
      data-use-case-section="logos"
      className="not-prose -mx-4 border-y border-line-structure px-6 py-2 sm:-mx-6 sm:px-8 md:-mx-8 md:px-10"
    >
      <div className="mx-auto xl:max-w-[840px]">
        <EnterpriseLogoGrid
          names={customerLogoNames}
          className="sm:grid-cols-4 xl:grid-flow-col xl:auto-cols-max xl:grid-cols-none xl:justify-between xl:px-0"
          hideStoryTags
        />
      </div>
    </section>
  );
}
