import { cn } from "@/lib/utils";
import React, { forwardRef } from "react";
import { HomeSection } from "@/components/home/HomeSection";

export const WrappedSection = forwardRef<
  HTMLElement,
  { children: React.ReactNode; className?: string; id?: string }
>((props, ref) => {
  return (
    <HomeSection
      ref={ref}
      id={props.id}
      className={cn(
        "pt-10 lg:pt-14 px-4 sm:px-6 md:px-8 md:max-w-none xl:max-w-none",
        props.className,
      )}
    >
      {props.children}
    </HomeSection>
  );
});

WrappedSection.displayName = "WrappedSection";
