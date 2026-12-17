import { Hero } from "./Hero";
import { OSS } from "./OSS";
import { Launches } from "./Launches";
import { Customers } from "./Customers";
import { Outro } from "./Outro";
import { Metrics } from "./MetricsLazy";
import { ShippingVelocity } from "./ShippingVelocityLazy";
import { SkillAdoption } from "./SkillAdoptionLazy";
import { WrappedSection } from "./components/WrappedSection";
import { SectionHeading } from "./components/SectionHeading";

export function Wrapped() {
  return (
    <main className="relative w-full">
      <Hero />
      <WrappedSection>
        <SectionHeading
          id="adoption"
          title="Adoption"
          subtitle="SDK downloads climbed 6x year over year to 13.9 every second all year — peaking at 23.3 per second in November — while GitHub stars nearly doubled."
        />
        <Metrics />
      </WrappedSection>
      <WrappedSection>
        <SectionHeading
          id="shipping-velocity"
          title="Shipping velocity"
          subtitle="Working side by side with coding agents more than doubled our merge cadence: 8,711 merged PRs, 9,779 commits, 133 changelog launches, and 53 net-new integrations."
        />
        <ShippingVelocity />
      </WrappedSection>
      <SkillAdoption />
      <OSS />
      <Launches />
      <Customers />
      <Outro />
    </main>
  );
}
