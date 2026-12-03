import Link from "next/link";
import { FeatureSketch } from "@/components/gateway/GatewayFeatureSketch";
import { CornerBox } from "@/components/ui/corner-box";
import { AIR_GAPPED_GUIDE_HREF, components, componentsSketch } from "./content";

// What runs where on /government, in the layout of the /gateway open source
// section. Keep it in sync with md-override/government.md.

export function GovernmentComponents() {
  return (
    <div className="grid items-stretch @3xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)]">
      <CornerBox className="flex min-w-0 flex-col">
        <div className="flex flex-col gap-3 px-5 py-5 text-[16px] leading-[1.5] text-text-secondary">
          <p>
            Langfuse is open source and does not require internet access. Every
            component of a deployment runs in your network, and nothing is sent
            to Langfuse.
          </p>
          <Link
            href={AIR_GAPPED_GUIDE_HREF}
            className="self-start text-[13px] underline decoration-line-structure underline-offset-4 hover:text-text-primary"
          >
            Air-gapped deployment guide →
          </Link>
        </div>
        <FeatureSketch sketch={componentsSketch} className="mt-auto" />
      </CornerBox>
      <CornerBox className="-mt-px grid gap-px bg-line-structure @xl:grid-cols-2 @3xl:-ml-px @3xl:mt-0">
        {components.map((component, i) => (
          <div
            key={component.title}
            className="flex min-w-0 flex-col gap-2 bg-surface-bg px-5 py-5"
          >
            <div className="font-mono text-[11px] text-text-tertiary">
              {String(i + 1).padStart(2, "0")}
            </div>
            <h3 className="font-analog text-[20px] leading-[1.2] text-text-primary">
              {component.title}
            </h3>
            <p className="text-[14px] leading-[1.5] text-text-secondary">
              {component.body}
            </p>
          </div>
        ))}
      </CornerBox>
    </div>
  );
}
