"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { TraceEmbedData } from "@/lib/trace-embed/public-trace";
import { COMPACT_WIDTH, TraceView } from "./app/TraceView";
import { embedCss } from "./embed-css.generated";
import { embedFontVariables } from "./fonts";

const MAX_WIDTH = 1100;
const GUTTER = 24;
const HEIGHT = 640;
const COMPACT_HEIGHT = 560;

/**
 * Widens the embed past the text column, centered on it and clamped to the
 * page's main area, so the two-pane trace view gets the room it has in the app.
 */
function useBreakout(ref: React.RefObject<HTMLDivElement | null>) {
  const [box, setBox] = useState({ width: 0, marginLeft: 0 });
  useLayoutEffect(() => {
    const host = ref.current;
    const column = host?.parentElement;
    if (!host || !column) return;
    const main = host.closest("main") ?? document.body;
    const update = () => {
      const columnRect = column.getBoundingClientRect();
      const mainRect = main.getBoundingClientRect();
      const width = Math.max(
        columnRect.width,
        Math.min(mainRect.width - GUTTER * 2, MAX_WIDTH),
      );
      if (width <= columnRect.width) {
        setBox({ width: Math.round(columnRect.width), marginLeft: 0 });
        return;
      }
      const centered = columnRect.left - (width - columnRect.width) / 2;
      const left = Math.min(
        Math.max(centered, mainRect.left + GUTTER),
        mainRect.right - GUTTER - width,
      );
      setBox({
        width: Math.round(width),
        marginLeft: Math.round(Math.min(0, left - columnRect.left)),
      });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(main);
    observer.observe(column);
    return () => observer.disconnect();
  }, [ref]);
  return box;
}

function useDocumentDark() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const html = document.documentElement;
    const update = () => setDark(html.classList.contains("dark"));
    update();
    const observer = new MutationObserver(update);
    observer.observe(html, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  return dark;
}

/**
 * Client host of the trace embed. The trace view renders into a shadow root
 * with its own compiled stylesheet, so docs styles and app styles stay apart.
 */
export function TraceEmbedViewer({
  data,
  source,
}: {
  data: TraceEmbedData;
  source: "live" | "snapshot";
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [shadowRoot, setShadowRoot] = useState<ShadowRoot | null>(null);
  const { width, marginLeft } = useBreakout(hostRef);
  const dark = useDocumentDark();

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    setShadowRoot(host.shadowRoot ?? host.attachShadow({ mode: "open" }));
  }, []);

  const compact = width > 0 && width < COMPACT_WIDTH;

  return (
    <div
      ref={hostRef}
      data-trace-embed={data.id}
      data-trace-source={source}
      className={`not-prose my-8 block rounded-lg border border-line-structure ${embedFontVariables}`}
      style={{
        height: compact ? COMPACT_HEIGHT : HEIGHT,
        width: width || undefined,
        marginLeft: marginLeft || undefined,
      }}
    >
      {shadowRoot && width
        ? createPortal(
            <>
              <style>{embedCss}</style>
              <div
                className={`lf-embed${dark ? " dark" : ""} h-full w-full overflow-hidden rounded-lg`}
              >
                <TraceView data={data} width={width} />
              </div>
            </>,
            shadowRoot,
          )
        : null}
    </div>
  );
}
