"use client";

import { FeatureSketch } from "@/components/gateway/GatewayFeatureSketch";
import { ChipCard } from "@/components/ui/chip-card";
import { cn } from "@/lib/utils";
import { type SecurityCard, securityRows } from "./content";

// Security and compliance controls, in the /gateway feature grid layout.
// Keep the copy in sync with md-override/government.md.

const titleClass = "text-[17px] font-medium leading-[1.3] text-text-primary";
const descriptionClass =
  "text-[14px] leading-[1.5] tracking-[-0.07px] text-text-tertiary";

function Card({ card }: { card: SecurityCard }) {
  return (
    <ChipCard
      href={card.href}
      tooltip="Read the docs"
      className="flex h-full w-full min-w-0 flex-col items-stretch overflow-hidden p-0"
    >
      <div className="flex h-full min-w-0 flex-col gap-1 px-4 pt-4">
        <div className={titleClass}>{card.title}</div>
        <p className={cn(descriptionClass, card.sketch ? "mb-3" : "pb-4")}>
          {card.description}
        </p>
        {card.sketch && (
          <FeatureSketch sketch={card.sketch} className="-mx-4 mt-auto" />
        )}
      </div>
    </ChipCard>
  );
}

export function GovernmentFeatureGrid() {
  return (
    <div className="flex flex-col gap-2">
      {securityRows.map((row) => (
        <div key={row[0].title} className="grid gap-2 @3xl:grid-cols-3">
          {row.map((card) => (
            <Card key={card.title} card={card} />
          ))}
        </div>
      ))}
    </div>
  );
}
