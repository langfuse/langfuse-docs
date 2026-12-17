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
          subtitle="SDK downloads climbed 6x year over year to 13.9 every second all year, peaking at 23.3 per second in November. GitHub stars nearly doubled."
        />
        <Metrics />
      </WrappedSection>
      <WrappedSection>
        <SectionHeading
          id="shipping-velocity"
          title="Shipping velocity"
          subtitle="Coding agents also accelerated our own shipping velocity. Merged PRs are up 120%, and that is not only from new team members joining."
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
