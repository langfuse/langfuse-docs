"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Banner as FumadocsBanner } from "fumadocs-ui/components/banner";
import { cn } from "@/lib/utils";

const ROTATE_INTERVAL_MS = 5000;

const BANNER_ITEMS = [
  {
    href: "/blog/introducing-gateway",
    content: (
      <>
        Langfuse launches AI Gateway <span aria-hidden>→</span>{" "}
        <span className="underline underline-offset-2">Learn more</span>
      </>
    ),
  },
  {
    href: "/wrapped",
    content: (
      <>
        Explore{" "}
        <span className="underline underline-offset-2">
          Langfuse Wrapped 2026
        </span>{" "}
        <span aria-hidden>→</span>
      </>
    ),
  },
] as const;

export function Banner() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const isPaused = isHovered || isFocused;

  useEffect(() => {
    if (isPaused) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % BANNER_ITEMS.length);
    }, ROTATE_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [isPaused]);

  return (
    <FumadocsBanner
      height="2rem"
      className="bg-black px-2 text-white sm:px-4 [&_a]:text-white"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsFocused(false);
        }
      }}
    >
      <div className="relative h-full w-full overflow-hidden">
        {BANNER_ITEMS.map((item, index) => {
          const isActive = index === activeIndex;
          return (
            <div
              key={item.href}
              aria-hidden={!isActive}
              className={cn(
                "absolute inset-0 flex items-center justify-center transition-all duration-300 ease-out motion-reduce:transition-none",
                isActive
                  ? "translate-y-0 opacity-100 pointer-events-auto"
                  : "translate-y-1.5 opacity-0 pointer-events-none",
              )}
            >
              <Link href={item.href} tabIndex={isActive ? 0 : -1}>
                {item.content}
              </Link>
            </div>
          );
        })}
      </div>
    </FumadocsBanner>
  );
}
