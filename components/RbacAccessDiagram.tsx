import type { ReactNode } from "react";
import { CornerBox } from "@/components/ui";
import { cn } from "@/lib/utils";

// How direct user roles and group roles combine on each project and on the
// organization. Used on /docs/administration/rbac#effective-access. Keep the
// labels in sync with renderRbacAccessDiagram in
// lib/markdown-component-renderers.js.

function CardTitle({ children }: { children: ReactNode }) {
  return (
    <div className="text-[14px] font-semibold leading-snug text-text-primary">
      {children}
    </div>
  );
}

function ScopeRow({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <div className="font-mono text-[11px] leading-none text-text-tertiary">
        {label}
      </div>
      <p className="mt-1 text-xs leading-relaxed text-text-secondary">
        {children}
      </p>
    </div>
  );
}

function CardDivider() {
  return (
    <div
      aria-hidden="true"
      className="my-2.5 border-t border-dashed border-line-divider-dash"
    />
  );
}

function PlusConnector({
  vertical,
  className,
}: {
  vertical?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative flex items-center justify-center",
        vertical ? "h-8 w-full" : "h-full w-full",
        className,
      )}
    >
      <div
        className={cn(
          "border-line-cta",
          vertical ? "h-full border-l" : "w-full border-t",
        )}
      />
      <span className="absolute flex h-5 w-5 items-center justify-center border border-line-structure bg-surface-bg font-mono text-xs font-medium leading-none text-text-primary">
        +
      </span>
    </div>
  );
}

function ArrowConnector({
  vertical,
  className,
}: {
  vertical?: boolean;
  className?: string;
}) {
  if (vertical) {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "flex h-8 w-full flex-col items-center text-line-cta",
          className,
        )}
      >
        <div className="w-0 flex-1 border-l border-current" />
        <svg
          width="10"
          height="6"
          viewBox="0 0 10 6"
          className="-mt-px shrink-0"
        >
          <path
            d="M1 1l4 4 4-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cn("flex h-full w-full items-center text-line-cta", className)}
    >
      <div className="h-0 flex-1 border-t border-current" />
      <svg width="6" height="10" viewBox="0 0 6 10" className="-ml-px shrink-0">
        <path
          d="M1 1l4 4-4 4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

function DirectRoleCard({ className }: { className?: string }) {
  return (
    <CornerBox className={cn("bg-surface-bg p-3.5", className)}>
      <CardTitle>Direct role</CardTitle>
      <ScopeRow label="On a project" className="mt-3">
        Project role if set (overrides own org role), else org role
      </ScopeRow>
      <CardDivider />
      <ScopeRow label="On the organization">Organization role</ScopeRow>
    </CornerBox>
  );
}

function GroupRolesCard({ className }: { className?: string }) {
  return (
    <CornerBox className={cn("bg-surface-bg p-3.5", className)}>
      <CardTitle>Group roles</CardTitle>
      <ScopeRow label="On a project" className="mt-3">
        Each group&apos;s org role + project role
      </ScopeRow>
      <CardDivider />
      <ScopeRow label="On the organization">
        Each group&apos;s org role
      </ScopeRow>
    </CornerBox>
  );
}

function CombinedAccessCard({ className }: { className?: string }) {
  return (
    <CornerBox
      className={cn(
        "flex flex-col justify-center bg-surface-bg p-3.5",
        className,
      )}
    >
      <span className="w-fit whitespace-nowrap bg-surface-cta-primary px-1.5 py-0.5 text-[14px] font-semibold leading-snug text-text-primary">
        Combined access
      </span>
      <p className="mt-2.5 text-xs leading-relaxed text-text-secondary">
        Every permission granted by the direct role or any group
      </p>
    </CornerBox>
  );
}

function WideDiagram() {
  return (
    <div
      aria-hidden="true"
      className="hidden grid-cols-[minmax(0,1fr)_32px_minmax(0,1fr)_32px_minmax(0,1fr)] grid-rows-[auto_1fr_auto_auto] @[560px]/rbac:grid"
    >
      <DirectRoleCard className="row-span-4 grid grid-rows-subgrid" />
      <PlusConnector className="row-span-4" />
      <GroupRolesCard className="row-span-4 grid grid-rows-subgrid" />
      <ArrowConnector className="row-span-4" />
      <CombinedAccessCard className="row-span-4" />
    </div>
  );
}

function CompactDiagram() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto flex max-w-[420px] flex-col @[560px]/rbac:hidden"
    >
      <DirectRoleCard />
      <PlusConnector vertical />
      <GroupRolesCard />
      <ArrowConnector vertical />
      <CombinedAccessCard />
    </div>
  );
}

export function RbacAccessDiagram() {
  return (
    <CornerBox withStripes className="my-6 p-4 sm:p-5">
      <figure className="not-prose @container/rbac m-0 text-left">
        <WideDiagram />
        <CompactDiagram />
        <figcaption className="sr-only">
          Direct role plus group roles resolves to combined access. On a
          project, a user&apos;s direct role is their project role if set
          (overriding their own organization role) or their organization role
          otherwise, combined with each group&apos;s organization role and
          project role. On the organization, the user&apos;s organization role
          combines with each group&apos;s organization role. The user gets every
          permission granted by the direct role or any group; groups never
          reduce access.
        </figcaption>
      </figure>
    </CornerBox>
  );
}
