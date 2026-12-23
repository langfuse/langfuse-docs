import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import sumupLogo from "@/components/home/img/sumup.svg";
import { wordmarkDisplaySize } from "@/components/shared/wordmark";

const linkClass =
  "whitespace-nowrap text-[13px] text-text-secondary underline decoration-line-structure underline-offset-4 hover:text-text-primary";

type QuoteLink = { href: string; label: string };

/**
 * A single customer quote with the customer's logo. Defaults to the SumUp
 * quote; other landing pages pass their own.
 */
export function GatewayCustomerQuote({
  quote = "Building on Langfuse we saved 30% of external BPO cost by deflecting 50% of support conversations to AI.",
  attribution = "Ana Casado, Head of Operations Data and AI at SumUp",
  logo = sumupLogo,
  logoAlt = "SumUp logo",
  logoHeight,
  links = [
    { href: "/users/sumup", label: "Read the SumUp story →" },
    { href: "/users", label: "All customer stories →" },
  ],
}: {
  quote?: string;
  attribution?: string;
  logo?: StaticImageData;
  logoAlt?: string;
  /** Display height in px for logos that aren't on the shared wordmark canvas. */
  logoHeight?: number;
  links?: QuoteLink[];
}) {
  const { width, height } = logoHeight
    ? { width: (logo.width * logoHeight) / logo.height, height: logoHeight }
    : wordmarkDisplaySize(logo, 64);

  return (
    <figure className="flex max-w-[1000px] flex-col gap-7">
      <blockquote className="font-analog text-[28px] leading-[1.15] tracking-[-0.01em] text-text-primary sm:text-[36px] lg:text-[42px]">
        {`“${quote}”`}
      </blockquote>
      <figcaption className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Image
          src={logo}
          alt={logoAlt}
          width={width}
          height={height}
          unoptimized
          className="h-auto w-auto opacity-70 grayscale dark:invert"
          style={{ width, height }}
        />
        <span className="text-[13px] text-text-tertiary">{attribution}</span>
      </figcaption>
      {links.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={linkClass}>
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </figure>
  );
}
