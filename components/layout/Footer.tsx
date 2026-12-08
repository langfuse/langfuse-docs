import { CornerBox } from "@/components/ui/corner-box";
import { Link } from "@/components/ui/link";
import { Text } from "@/components/ui/text";
import { CookieSettingsButton } from "@/components/layout/CookieSettingsButton";
import IconGithub from "@/components/icons/github";
import IconDiscord from "@/components/icons/discord";
import IconX from "@/components/icons/x";
import IconYoutube from "@/components/icons/youtube";
import IconLinkedin from "@/components/icons/linkedin";
import { cn } from "@/lib/utils";
import {
  industryLinks,
  productLinks,
  useCaseLinks,
  type NavPanelLink,
} from "@/lib/nav-links";

const socialLinks = [
  {
    name: "GitHub",
    href: "https://github.com/langfuse/langfuse",
    icon: IconGithub,
  },
  { name: "Discord", href: "/discord", icon: IconDiscord },
  { name: "X", href: "https://x.com/langfuse", icon: IconX },
  {
    name: "YouTube",
    href: "https://www.youtube.com/@langfuse",
    icon: IconYoutube,
  },
  {
    name: "LinkedIn",
    href: "https://www.linkedin.com/company/langfuse/",
    icon: IconLinkedin,
  },
];

type FooterLink = { name: string; href: string };
type FooterSection = { heading: string; items: FooterLink[] };

const toFooterLinks = (links: NavPanelLink[]): FooterLink[] =>
  links.map(({ name, href }) => ({ name, href }));

// Product and Solutions derive from the main navigation so new entries appear in both.
const menuColumns: FooterSection[][] = [
  [
    {
      heading: "Product",
      items: [
        // "Documentation" is already listed under Developers.
        ...toFooterLinks(productLinks.filter((link) => link.href !== "/docs")),
        { name: "Pricing", href: "/pricing" },
        { name: "Enterprise", href: "/enterprise" },
      ],
    },
    {
      heading: "Solutions",
      items: [
        { name: "Langfuse for Agents", href: "/agents" },
        ...toFooterLinks(useCaseLinks),
        ...toFooterLinks(industryLinks),
      ],
    },
  ],
  [
    {
      heading: "Developers",
      items: [
        { name: "Documentation", href: "/docs" },
        { name: "Self-Hosting", href: "/self-hosting" },
        { name: "SDKs", href: "/docs/observability/sdk/overview" },
        { name: "Integrations", href: "/integrations" },
        { name: "API Reference", href: "/docs/api-and-data-platform/overview" },
        { name: "Status", href: "https://status.langfuse.com" },
        { name: "Talk to Us", href: "/talk-to-us" },
      ],
    },
  ],
  [
    {
      heading: "Resources",
      items: [
        { name: "Academy", href: "/academy" },
        { name: "Blog", href: "/blog" },
        { name: "Changelog", href: "/changelog" },
        { name: "Events", href: "/events" },
        { name: "Roadmap", href: "/docs/roadmap" },
        { name: "Example Project", href: "/docs/demo" },
        { name: "Customers", href: "/users" },
        { name: "Compare", href: "/compare" },
        { name: "AI Engineering Library", href: "/academy/library" },
        { name: "Workshop", href: "/workshop" },
        { name: "Walkthroughs", href: "/guides" },
      ],
    },
  ],
  [
    {
      heading: "Company",
      items: [
        { name: "About Us", href: "/about" },
        { name: "Partners", href: "/partners" },
        { name: "Careers", href: "/careers" },
        { name: "Handbook", href: "/handbook" },
        { name: "Press", href: "/press" },
        { name: "Security", href: "/security" },
        { name: "Support", href: "/support" },
        { name: "Open source", href: "/handbook/chapters/open-source" },
      ],
    },
  ],
];

const bottomLinks = [
  { name: "Terms", href: "/terms" },
  { name: "Privacy", href: "/privacy" },
  {
    name: "Imprint",
    href: "https://clickhouse.com/legal/agreements/imprint-Impressum",
  },
  { name: "Cookie Policy", href: "/cookie-policy" },
];

const linkClassName =
  "text-text-tertiary transition-colors hover:text-text-primary";
const footerTextClassName = "text-[13px] leading-[150%] lg:leading-[150%]";
const footerMonoTextClassName = cn(footerTextClassName, "font-mono");
const footerLinkTextClassName = cn(
  footerTextClassName,
  "text-left text-inherit transition-[color]",
);
const footerMonoLinkTextClassName = cn(
  footerMonoTextClassName,
  "text-left text-inherit transition-[color]",
);
const footerMutedTextClassName = cn(
  footerMonoTextClassName,
  "text-left text-text-disabled",
);

export function Footer({ className }: { className?: string }) {
  return (
    <footer
      className={cn(
        "px-4 pb-20 mx-auto mt-20 w-full sm:px-8 md:px-0 md:max-w-[680px] xl:max-w-[840px]",
        className,
      )}
    >
      {/* Social icons row */}
      <CornerBox className="flex gap-6 items-center p-4 -mb-px bg-transparent">
        {socialLinks.map((s) => {
          const Icon = s.icon;
          const isExternal = s.href.startsWith("http");
          return (
            <Link
              key={s.name}
              href={s.href}
              aria-label={s.name}
              className={cn(
                linkClassName,
                "-m-3 inline-flex size-11 items-center justify-center",
              )}
              {...(isExternal && {
                target: "_blank",
                rel: "nofollow noreferrer",
              })}
            >
              <Icon className="size-5" />
            </Link>
          );
        })}
      </CornerBox>
      <CornerBox className="flex flex-col bg-transparent">
        {/* Link columns */}
        <div className="grid grid-cols-2 gap-8 justify-between items-stretch p-4 md:flex md:flex-row">
          {menuColumns.map((sections) => (
            <div key={sections[0].heading} className="flex flex-col gap-8">
              {sections.map((section) => (
                <div key={section.heading} className="flex flex-col gap-4">
                  <Text size="s" className={footerMutedTextClassName}>
                    {section.heading}
                  </Text>
                  <ul className="flex flex-col gap-3">
                    {section.items.map((item) => (
                      <li key={item.href}>
                        <Link href={item.href} className={linkClassName}>
                          <Text size="s" className={footerLinkTextClassName}>
                            {item.name}
                          </Text>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ))}
        </div>
      </CornerBox>
      <CornerBox className="flex flex-col -mt-px bg-transparent">
        {/* Bottom bar */}
        <div className="flex flex-wrap gap-y-2 gap-x-6 items-center px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-y-1 gap-x-4 max-[390px]:gap-x-3">
            {bottomLinks.map((link) => (
              <Link key={link.name} href={link.href} className={linkClassName}>
                <Text size="s" className={footerMonoLinkTextClassName}>
                  {link.name}
                </Text>
              </Link>
            ))}
            <CookieSettingsButton
              className={linkClassName}
              textClassName={footerMonoLinkTextClassName}
            />
          </div>
        </div>
      </CornerBox>
      <CornerBox className="flex flex-col gap-y-4 sm:flex-row justify-between sm:items-center px-4 py-2.5 -mt-px bg-transparent">
        <Text size="s" className={footerMutedTextClassName}>
          &copy; 2022&ndash;{new Date().getFullYear()} ClickHouse, Inc.
        </Text>
        <Text size="s" className={footerMutedTextClassName}>
          Design by{" "}
          <Link
            href="https://altalogy.com/?ref=langfuse"
            target="_blank"
            rel="nofollow noreferrer"
            className={linkClassName}
          >
            <span>Altalogy</span>
          </Link>
        </Text>
      </CornerBox>
    </footer>
  );
}
