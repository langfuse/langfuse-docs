import type { ReactNode } from "react";

/**
 * Yellow heading highlight. The font's line box sits high on the glyphs, so
 * the colour is drawn as a background moved down by 0.07em: even space above
 * the capitals and below the descenders. It sits behind the heading's text
 * (-z-10), so it never covers the descenders of the line above; the heading
 * needs `isolate` to keep it above the page background.
 */
export function Highlight({ children }: { children: ReactNode }) {
  return (
    <span className="relative -z-10 -mx-1.5 box-decoration-clone bg-[linear-gradient(var(--surface-cta-primary),var(--surface-cta-primary))] bg-[length:100%_calc(100%-0.07em)] bg-bottom bg-no-repeat px-1.5 pb-[0.07em]">
      {children}
    </span>
  );
}
