import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { changelogSource } from "@/lib/source";
import {
  loadPage,
  buildSectionJsonLd,
  buildSectionMetadata,
  primitiveOnly,
} from "@/lib/mdx-page";
import { JsonLd } from "@/components/JsonLd";
import { getMDXComponents } from "@/mdx-components";
import { ContentColumns } from "@/components/layout";
import { DocBodyChrome } from "@/components/DocBodyChrome";
import { ChangelogFrontMatterProvider } from "@/components/changelog/ChangelogFrontMatterContext";
import type { ChangelogFrontMatter } from "@/components/changelog/ChangelogFrontMatterContext";
import { MainContentWrapper } from "@/components/MainContentWrapper";
import { PageFooterNav } from "@/components/PageFooterNav";
import { getPageFooterItems } from "@/lib/page-footer-nav";

type PageProps = {
  params: Promise<{ slug: string[] }>;
};

export default async function ChangelogPostPage(props: PageProps) {
  const { slug } = await props.params;
  const result = await loadPage(changelogSource, slug);
  if (!result) notFound();
  const { page, MDX } = result;
  const jsonLd = buildSectionJsonLd(page, "changelog", "Changelog", slug);

  const frontMatter = primitiveOnly(
    page.data as unknown as Record<string, unknown>,
  ) as ChangelogFrontMatter;
  const footerItems = getPageFooterItems(
    changelogSource.getPages().filter((page) => page.url !== "/changelog"),
    page.url,
    {
      getDate: (page) => page.data.date as string | undefined,
      getTitle: (page) => page.data.title,
    },
  );

  return (
    <ContentColumns footerClassName="xl:max-w-[680px]">
      <div className="mx-auto w-full max-w-[680px] px-4 py-6 md:px-0">
        {jsonLd ? <JsonLd data={jsonLd} /> : null}
        <ChangelogFrontMatterProvider frontMatter={frontMatter}>
          <MainContentWrapper>
            <DocBodyChrome withProse>
              <MDX components={getMDXComponents()} />
            </DocBodyChrome>
          </MainContentWrapper>
          <PageFooterNav items={footerItems} className="mt-10" />
        </ChangelogFrontMatterProvider>
      </div>
    </ContentColumns>
  );
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { slug } = await props.params;
  const page = changelogSource.getPage(slug);
  if (!page) return { title: "Not Found" };
  return buildSectionMetadata(page, "changelog", "Changelog", slug);
}

export function generateStaticParams() {
  return changelogSource.generateParams();
}
