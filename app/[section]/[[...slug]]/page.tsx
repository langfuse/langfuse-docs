import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  SECTION_CONFIG,
  DEDICATED_APP_SECTIONS,
  MARKETING_SLUGS,
  SECTION_SLUGS,
  MARKETING_SECTIONS,
  USE_CASE_SECTIONS,
  NO_SIDEBAR_SECTIONS,
} from "@/lib/section-registry";
import { loadPage, buildSectionMetadata, primitiveOnly } from "@/lib/mdx-page";
import { buildPageUrl } from "@/lib/og-url";
import { getMDXComponents } from "@/mdx-components";
import { WrappedDataProvider } from "@/components/wrapped/WrappedDataContext";
import { DocBodyChrome } from "@/components/DocBodyChrome";
import { usersSource, changelogSource } from "@/lib/source";
import { sortCustomerStoriesByMetaOrder } from "@/lib/sortCustomerStoriesByMeta";
import { cn } from "@/lib/utils";
import {
  contentWidthClasses,
  type ContentWidthType,
  type ResolvedContentWidth,
} from "@/lib/content-width";

type PageProps = {
  params: Promise<{ section: string; slug?: string[] }>;
};

export default async function SectionDocPage(props: PageProps) {
  const params = await props.params;
  const { section, slug: slugParam } = params;
  const slug = slugParam ?? [];
  const isMarketing = MARKETING_SECTIONS.has(
    section as (typeof MARKETING_SLUGS)[number],
  );
  const effectiveSlug = isMarketing ? [section] : slug;
  const isUseCase = USE_CASE_SECTIONS.has(section);
  const isFlushWithNav = NO_SIDEBAR_SECTIONS.has(section);
  const isWrapped = section === "wrapped";

  if (!SECTION_SLUGS.includes(section)) notFound();
  if (DEDICATED_APP_SECTIONS.has(section)) notFound();
  // Marketing entries are single pages: the slug is ignored when building
  // `effectiveSlug`, so without this guard every `/{marketing}/{anything}`
  // path rendered the parent page with a 200 and became an indexable
  // duplicate of it.
  if (isMarketing && slug.length > 0) notFound();

  const config = SECTION_CONFIG[section as keyof typeof SECTION_CONFIG];
  const result = await loadPage(config.source, effectiveSlug);
  if (!result) notFound();
  const { MDX, page } = result;

  const contentWidth: ResolvedContentWidth =
    ((page.data as Record<string, unknown>).contentWidth as
      | ContentWidthType
      | undefined) ?? "default";

  let bodyClient = <MDX components={getMDXComponents()} />;

  if (isWrapped) {
    bodyClient = (
      <WrappedDataProvider
        data={{
          usersPages: sortCustomerStoriesByMetaOrder(
            usersSource.getPages().map((p) => ({
              route: p.url,
              name: p.data.title,
              title: p.data.title,
              frontMatter: primitiveOnly(
                p.data as unknown as Record<string, unknown>,
              ),
            })),
          ),
          changelogPages: changelogSource.getPages().map((p) => ({
            route: p.url,
            name: p.data.title,
            title: p.data.title,
            frontMatter: primitiveOnly(
              p.data as unknown as Record<string, unknown>,
            ),
          })),
        }}
      >
        {bodyClient}
      </WrappedDataProvider>
    );
  }

  // Custom landing pages (Wrapped) sit in HomeLayout like the homepage:
  // no docs prose chrome, copy toolbar, or extra content-column padding.
  if (isWrapped) {
    return (
      <div data-content-width="full" className="w-full">
        <DocBodyChrome withProse={false} showCopyButton={false}>
          {bodyClient}
        </DocBodyChrome>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "mx-auto w-full pb-10 md:pb-16",
        isUseCase ? "pt-4 md:pt-8" : "pt-10 md:pt-16",
        contentWidthClasses[contentWidth],
        // `full` padding would inset the bordered card inside the navbar.
        // Override every breakpoint; `px-0` alone does not clear sm:/md: padding.
        isFlushWithNav && "px-0 sm:px-0 md:px-0",
      )}
      data-content-width={contentWidth}
      data-flush={isFlushWithNav ? "" : undefined}
      data-use-case={isUseCase ? section.replaceAll("-", "_") : undefined}
      data-use-case-page={isUseCase ? `/${section}` : undefined}
    >
      <DocBodyChrome
        withProse
        showCopyButton={!isUseCase}
        showFeedback={section !== "gateway"}
      >
        {bodyClient}
      </DocBodyChrome>
    </div>
  );
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const params = await props.params;
  const { section, slug: slugParam } = params;
  const slug = slugParam ?? [];
  const isMarketing = MARKETING_SECTIONS.has(section);
  const effectiveSlug = isMarketing ? [section] : slug;

  if (!SECTION_SLUGS.includes(section)) {
    return { title: "Not Found" };
  }
  // Matches the guard in the page component, so a deep path under a marketing
  // page does not advertise a canonical URL for a route that 404s.
  if (isMarketing && slug.length > 0) {
    return { title: "Not Found" };
  }
  const config = SECTION_CONFIG[section];
  const page = config.source.getPage(effectiveSlug);

  if (!page) return { title: "Not Found" };
  return buildSectionMetadata(
    page as any,
    section,
    config.title,
    effectiveSlug,
    // Marketing pages route as `/${section}` but use `[section]` as their
    // Fumadocs slug, so the default `pagePath` would double the segment
    // (e.g. `/careers/careers`). Pin the canonical to the real public path.
    isMarketing
      ? {
          canonicalFallback: buildPageUrl(`/${section}`),
          publicPath: `/${section}`,
        }
      : undefined,
  );
}

export function generateStaticParams() {
  const params: { section: string; slug?: string[] }[] = [];
  for (const section of SECTION_SLUGS) {
    if (DEDICATED_APP_SECTIONS.has(section)) continue;
    const config = SECTION_CONFIG[section];
    const isMarketing = MARKETING_SECTIONS.has(section);
    if (isMarketing) {
      params.push({ section });
    } else {
      const slugs = config.source.generateParams();
      for (const { slug } of slugs) {
        params.push(slug.length > 0 ? { section, slug } : { section });
      }
    }
  }

  return params;
}
