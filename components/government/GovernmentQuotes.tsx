import Image from "next/image";
import { CornerBox } from "@/components/ui/corner-box";
import { customerQuotes } from "./content";

// Customer quotes on /government. Keep them in sync with
// md-override/government.md.

export function GovernmentQuotes() {
  return (
    <div className="grid gap-2 @3xl:grid-cols-3">
      {customerQuotes.map((item) => (
        <CornerBox key={item.org} className="flex min-w-0 flex-col p-0">
          <figure className="flex h-full flex-col gap-6 px-5 py-6">
            <div className="flex h-10 items-center">
              <Image
                src={item.logo}
                alt={`${item.org} logo`}
                width={(item.logo.width * item.logoHeight) / item.logo.height}
                height={item.logoHeight}
                unoptimized
                className="dark:invert"
              />
            </div>
            <blockquote className="font-analog text-[22px] leading-[1.25] tracking-[-0.01em] text-text-primary">
              {`“${item.quote}”`}
            </blockquote>
            <figcaption className="mt-auto text-[13px] text-text-tertiary">
              {item.person}, {item.org}
            </figcaption>
          </figure>
        </CornerBox>
      ))}
    </div>
  );
}
