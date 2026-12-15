"use client";
import React, { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import {
  Tabs as FumadocsTabs,
  Tab as FumadocsTab,
  TabsList as FumadocsTabsList,
  TabsTrigger as FumadocsTabsTrigger,
} from "fumadocs-ui/components/tabs";
import { cn } from "@/lib/utils";
import { CornerBox } from "./ui";

const KEY_PREFIX = "synced-tabs:";
const DEFAULT_STORAGE_KEY = "language";
const normalize = (s: string) => s.trim().toLowerCase();

type Store = {
  getSnapshot: () => string | null;
  subscribe: (cb: () => void) => () => void;
  set: (label: string) => void;
  receive: (next: string | null) => void;
};

function createStore(key: string): Store {
  const entry: { value: string | null; subs: Set<() => void> } = {
    value: null,
    subs: new Set(),
  };
  const notify = () => entry.subs.forEach((cb) => cb());

  if (typeof window !== "undefined") {
    try {
      const saved = window.localStorage.getItem(key);
      if (saved != null) entry.value = saved;
    } catch {}
  }

  return {
    getSnapshot: () => entry.value,
    subscribe: (cb) => {
      entry.subs.add(cb);
      return () => entry.subs.delete(cb);
    },
    set: (label: string) => {
      if (entry.value === label) return;
      entry.value = label;
      notify();
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(key, label);
        } catch {}
      }
    },
    receive: (next) => {
      if (entry.value === next) return;
      entry.value = next;
      notify();
    },
  };
}

// One store per storage key, so tab groups with different keys keep
// independent selections.
const stores = new Map<string, Store>();

function getStore(storageKey: string): Store {
  const key = `${KEY_PREFIX}${storageKey}`;
  let store = stores.get(key);
  if (!store) {
    store = createStore(key);
    stores.set(key, store);
  }
  return store;
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e: StorageEvent) => {
    if (e.key == null) return;
    stores.get(e.key)?.receive(e.newValue);
  });
}

function toValue(s: string): string {
  return s.toLowerCase().replace(/\s/g, "-");
}

export function LangTab({
  className,
  forceMount = true,
  ...props
}: React.ComponentProps<typeof FumadocsTab>) {
  return (
    <FumadocsTab
      // Fumadocs 16.12+ unmounts inactive tabs by default. Keep previous
      // behavior so TOC/hash links and mermaid/code in other tabs still work.
      forceMount={forceMount}
      className={cn(
        "pt-4 text-sm bg-transparent rounded-none prose-no-margin bg-stripe-pattern",
        className,
      )}
      {...props}
    />
  );
}

export function LangTabs(props: {
  items: any[];
  children: React.ReactNode;
  defaultIndex?: number;
  onChange?: (next: number) => void;
  /** Tab groups with the same key share the selected label across the site. */
  storageKey?: string;
}) {
  const {
    items,
    children,
    defaultIndex = 0,
    onChange,
    storageKey = DEFAULT_STORAGE_KEY,
  } = props;
  const store = getStore(storageKey);

  const labels: (string | null)[] = useMemo(() => {
    return items.map((it) => {
      if (typeof it === "string") return it;
      if (
        it &&
        typeof it === "object" &&
        "label" in it &&
        typeof it.label === "string"
      )
        return it.label as string;
      return null;
    });
  }, [items]);

  const values = useMemo(
    () => labels.map((l, i) => (l ? toValue(l) : String(i))),
    [labels],
  );
  const storedLabel = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );

  const initialLabel = useMemo(
    () => labels[defaultIndex] ?? null,
    [labels, defaultIndex],
  );

  useEffect(() => {
    if (storedLabel == null && initialLabel) store.set(initialLabel);
  }, [store, storedLabel, initialLabel]);

  const [internalValue, setInternalValue] = React.useState(
    values[defaultIndex] ?? values[0],
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const pendingOffsetRef = useRef<number | null>(null);

  useEffect(() => {
    const target = storedLabel ?? initialLabel;
    if (target) {
      const idx = labels.findIndex(
        (l) => typeof l === "string" && normalize(l) === normalize(target),
      );
      if (idx !== -1) {
        setInternalValue(values[idx]);
        return;
      }
      const asNum = Number(target);
      if (!Number.isNaN(asNum) && asNum >= 0 && asNum < items.length) {
        setInternalValue(values[asNum]);
        return;
      }
    }
  }, [storedLabel, initialLabel, labels, items.length, values]);

  useEffect(() => {
    if (pendingOffsetRef.current !== null && containerRef.current) {
      const savedOffset = pendingOffsetRef.current;
      pendingOffsetRef.current = null;
      const restoreScroll = () => {
        if (containerRef.current) {
          const currentRect = containerRef.current.getBoundingClientRect();
          const scrollAdjustment = currentRect.top - savedOffset;
          if (Math.abs(scrollAdjustment) > 1) {
            window.scrollBy({ top: scrollAdjustment, behavior: "instant" });
          }
        }
      };
      restoreScroll();
      requestAnimationFrame(restoreScroll);
      setTimeout(restoreScroll, 0);
      setTimeout(restoreScroll, 50);
    }
  }, [internalValue]);

  const handleValueChange = (v: string) => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      pendingOffsetRef.current = rect.top;
    }
    setInternalValue(v);
    const idx = values.indexOf(v);
    const label = idx !== -1 ? labels[idx] : null;
    if (typeof label === "string") store.set(label);
    else store.set(v);
    if (typeof onChange === "function" && idx !== -1) onChange(idx);
  };

  return (
    <div ref={containerRef}>
      <CornerBox>
        <FumadocsTabs
          key={internalValue}
          defaultValue={internalValue}
          className="flex overflow-hidden flex-col my-0 rounded-none border-none"
        >
          <FumadocsTabsList
            className={
              "flex overflow-x-auto overflow-y-hidden flex-nowrap gap-2 px-4 pt-1 rounded-none border-b sm:gap-4 not-prose border-line-structure min-h-9 bg-surface-bg"
            }
          >
            {items.map((item, i) => (
              <FumadocsTabsTrigger
                key={i}
                value={values[i]}
                onClick={() => handleValueChange(values[i])}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-none border-b border-transparent pb-2 pt-1.5 text-xs text-text-tertiary transition-colors font-[430] hover:text-foreground cursor-pointer disabled:pointer-events-none disabled:opacity-50 data-[state=active]:border-line-cta data-[state=active]:text-text-primary data-[state=active]:font-medium"
              >
                {typeof item === "string" ? item : (item?.label ?? String(i))}
              </FumadocsTabsTrigger>
            ))}
          </FumadocsTabsList>
          {React.Children.map(children, (child, i) => {
            if (!React.isValidElement(child)) return child;
            return React.cloneElement(
              child as React.ReactElement<{ value: string }>,
              {
                value: values[i] ?? String(i),
              },
            );
          })}
        </FumadocsTabs>
      </CornerBox>
    </div>
  );
}

export const LangTabsWithTab = Object.assign(LangTabs, { Tab: LangTab });
