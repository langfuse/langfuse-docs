import { GatewayCustomerQuote } from "@/components/gateway/GatewayCustomerQuote";
import { customerQuote } from "./content";

// The customer quote for /government. Not on the page until the quote is
// approved: add a "customers" section to content/marketing/government.mdx
// and md-override/government.md together.
export function GovernmentQuote() {
  return (
    <GatewayCustomerQuote
      {...customerQuote}
      links={[{ href: "/users", label: "All customer stories →" }]}
    />
  );
}
