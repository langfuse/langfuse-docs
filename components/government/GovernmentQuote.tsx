import { GatewayCustomerQuote } from "@/components/gateway/GatewayCustomerQuote";
import { customerQuote } from "./content";

// The customer quote on /government. Keep it in sync with
// md-override/government.md.
export function GovernmentQuote() {
  return (
    <GatewayCustomerQuote
      {...customerQuote}
      links={[{ href: "/users", label: "All customer stories →" }]}
    />
  );
}
