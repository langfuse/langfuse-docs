import localFont from "next/font/local";

// Faces and metrics must match the Langfuse app so text wraps where it does there.
const plexMono = localFont({
  src: [
    {
      path: "./fonts/IBMPlexMono-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/IBMPlexMono-Bold.woff2",
      weight: "460",
      style: "normal",
    },
  ],
  variable: "--font-plex-mono",
  display: "swap",
  preload: false,
});

const plexSans = localFont({
  src: "./fonts/IBMPlexSans-Variable.woff2",
  weight: "100 700",
  style: "normal",
  variable: "--font-plex-sans",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "size-adjust", value: "102%" },
    { prop: "ascent-override", value: "94.8%" },
    { prop: "descent-override", value: "20.69%" },
    { prop: "line-gap-override", value: "0%" },
    { prop: "unicode-range", value: "U+0-274B, U+274D-10FFFF" },
  ],
});

/** Declares the font variables; set on the shadow host so the embed inherits them. */
export const embedFontVariables = `${plexMono.variable} ${plexSans.variable}`;
