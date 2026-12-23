"use client";

import dynamic from "next/dynamic";

export const ShippingVelocity = dynamic(
  () =>
    import("./ShippingVelocity").then((m) => ({
      default: m.ShippingVelocity,
    })),
  { ssr: false },
);
