import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { usersSource } from "@/lib/source";
import {
  loadPage,
  buildSectionJsonLd,
  buildSectionMetadata,
} from "@/lib/mdx-page";
import { JsonLd } from "@/components/JsonLd";
import { getMDXComponents } from "@/mdx-components";
import { DocBodyChrome } from "@/components/DocBodyChrome";
import { MainContentWrapper } from "@/components/MainContentWrapper";
import {
  BlogArticleSignupCta,
  BlogCloudCta,
} from "@/components/blog/BlogCloudCta";
import { HomeAside } from "@/components/home/layout/HomeAside";
import { ContentColumns } from "@/components/layout";

type PageProps = {
  params: Promise<{ slug: string[] }>;
};

export default async function UserStoryPage(props: PageProps) {
  const { slug } = await props.params;
  const result = await loadPage(usersSource, slug);
  if (!result) notFound();
  const { page, MDX } = result;
  const jsonLd = buildSectionJsonLd(page, "users", "Customers", slug);

  return (
    <ContentColumns
      rightSidebar={
        <HomeAside cta={<BlogCloudCta surface="customer_story" />} />
      }
      footerClassName="xl:max-w-[680px]"
    >
      <div className="mx-auto w-full max-w-[680px] px-4 py-6 md:px-0">
        {jsonLd ? <JsonLd data={jsonLd} /> : null}
        <MainContentWrapper>
          <DocBodyChrome>
            <MDX components={getMDXComponents()} />
          </DocBodyChrome>
        </MainContentWrapper>
        <BlogArticleSignupCta
          surface="customer_story"
          className="my-10 wide:hidden"
        />
      </div>
    </ContentColumns>
  );
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { slug } = await props.params;
  const page = usersSource.getPage(slug);
  if (!page) return { title: "Not Found" };
  return buildSectionMetadata(page, "users", "Customers", slug);
}

export function generateStaticParams() {
  return usersSource.generateParams().filter((p) => p.slug.length > 0);
}
