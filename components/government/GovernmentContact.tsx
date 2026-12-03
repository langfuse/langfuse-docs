import { FeatureSketch } from "@/components/gateway/GatewayFeatureSketch";
import { Button } from "@/components/ui/button";
import { CornerBox } from "@/components/ui/corner-box";
import {
  AIR_GAPPED_GUIDE_HREF,
  contactSketch,
  TALK_TO_US_HREF,
} from "./content";

/** Closing section of /government, in the /gateway signup box layout. */
export function GovernmentContact() {
  return (
    <section
      data-use-case-section="closing_cta"
      className="px-5 pb-4 pt-28 sm:px-10 sm:pt-40 xl:px-7"
    >
      <CornerBox className="grid items-center gap-x-6 px-5 py-10 sm:px-10 sm:py-12 @3xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          <h2
            id="talk-to-us"
            data-toc-title="Talk to us"
            className="scroll-mt-36 text-[34px] leading-[1.08] text-text-primary sm:text-[42px]"
          >
            Talk to the public sector team
          </h2>
          <p className="mt-4 max-w-[52ch] text-[16px] leading-[1.5] text-text-secondary">
            Get a trial or production Government key, and help from named
            engineers to deploy and operate Langfuse inside your boundary.
          </p>
          <div className="-mx-1 mt-8 flex flex-wrap gap-3">
            <Button
              href={TALK_TO_US_HREF}
              size="default"
              className="w-auto"
              wrapperClassName="w-fit"
            >
              Talk to us
            </Button>
            <Button
              href={AIR_GAPPED_GUIDE_HREF}
              variant="secondary"
              size="default"
              className="w-auto"
              wrapperClassName="w-fit"
            >
              Air-gapped guide
            </Button>
          </div>
        </div>
        <FeatureSketch sketch={contactSketch} className="hidden @3xl:block" />
      </CornerBox>
    </section>
  );
}
