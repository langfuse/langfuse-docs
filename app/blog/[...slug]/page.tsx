import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { blogSource } from "@/lib/source";
import {
  loadPage,
  buildSectionJsonLd,
  buildSectionMetadata,
} from "@/lib/mdx-page";
import { JsonLd } from "@/components/JsonLd";
import { getBlogTagCounts } from "@/lib/blog-index";
import { getMDXComponents } from "@/mdx-components";
import { ContentColumns } from "@/components/layout";
import { BlogPostSidebar } from "@/components/blog/BlogPostSidebar";
import {
  BlogArticleSignupCta,
  BlogCloudCta,
} from "@/components/blog/BlogCloudCta";
import { HomeAside } from "@/components/home/layout/HomeAside";
import { DocBodyChrome } from "@/components/DocBodyChrome";
import { MainContentWrapper } from "@/components/MainContentWrapper";
import { PageFooterNav } from "@/components/PageFooterNav";
import { getPageFooterItems } from "@/lib/page-footer-nav";

type PageProps = {
  params: Promise<{ slug: string[] }>;
};

export default async function BlogPostPage(props: PageProps) {
  const { slug } = await props.params;
  const result = await loadPage(blogSource, slug);
  if (!result) notFound();
  const { page, MDX } = result;
  const jsonLd = buildSectionJsonLd(page, "blog", "Blog", slug);

  const { tags, total } = getBlogTagCounts();

  const footerItems = getPageFooterItems(
    blogSource
      .getPages()
      .filter(
        (page) => page.url !== "/blog" && page.data.showInBlogIndex !== false,
      ),
    page.url,
    {
      getDate: (page) => page.data.date as string | undefined,
      getTitle: (page) => page.data.title,
    },
  );

  return (
    <ContentColumns
      leftSidebar={<BlogPostSidebar tags={tags} totalPosts={total} />}
      rightSidebar={<HomeAside cta={<BlogCloudCta />} />}
      footerClassName="xl:max-w-[680px]"
    >
      <div className="mx-auto w-full max-w-[680px] px-4 py-6 md:px-0">
        {jsonLd ? <JsonLd data={jsonLd} /> : null}
        <MainContentWrapper>
          <DocBodyChrome withProse>
            <MDX components={getMDXComponents()} />
          </DocBodyChrome>
        </MainContentWrapper>
        <BlogArticleSignupCta className="my-10 wide:hidden" />
        <PageFooterNav items={footerItems} className="mt-10" />
      </div>
    </ContentColumns>
  );
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { slug } = await props.params;
  const page = blogSource.getPage(slug);
  if (!page) return { title: "Not Found" };
  return buildSectionMetadata(page, "blog", "Blog", slug);
}

export function generateStaticParams() {
  return blogSource.generateParams();
}
