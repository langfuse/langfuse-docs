import { useId } from "react";
import { CornerBox } from "@/components/ui";

// Resolution of direct user roles and group roles into effective access on
// /docs/administration/rbac#effective-access. Keep labels in sync with
// renderRbacAccessDiagram in lib/markdown-component-renderers.js.

const groupLabelStyle = {
  fontFamily: "var(--font-sans)",
  fontSize: 13,
  fontWeight: 600,
  fill: "var(--text-primary)",
} as const;

const pillTextStyle = {
  fontFamily: "var(--font-sans)",
  fontSize: 13,
  fill: "var(--text-secondary)",
} as const;

const gateTitleStyle = {
  fontFamily: "var(--font-sans)",
  fontSize: 12.5,
  fontWeight: 600,
  fill: "var(--text-primary)",
} as const;

const gateMetaStyle = {
  fontFamily: "var(--font-mono)",
  fontSize: 11,
  fill: "var(--text-secondary)",
} as const;

const boundaryStyle = {
  fill: "var(--surface-bg)",
  fillOpacity: 0.55,
  stroke: "var(--line-cta)",
  strokeWidth: 1,
  strokeDasharray: "3 3",
} as const;

const boxStyle = {
  fill: "var(--surface-bg)",
  stroke: "var(--line-structure)",
  strokeWidth: 1,
} as const;

const wireStyle = {
  fill: "none",
  stroke: "var(--line-cta)",
  strokeWidth: 1.25,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;

const raisedShadow =
  "drop-shadow(-1px 2px 5px rgba(0, 0, 0, 0.04)) drop-shadow(-4px 8px 9px rgba(0, 0, 0, 0.03))";

function RolePill({ y, label }: { y: number; label: string }) {
  return (
    <g>
      <rect x={14} y={y} width={124} height={30} rx={2} style={boxStyle} />
      <text x={26} y={y + 19.5} style={pillTextStyle}>
        {label}
      </text>
    </g>
  );
}

function WideDiagram({ arrowId }: { arrowId: string }) {
  return (
    <div aria-hidden="true" className="hidden @[560px]/rbac:block">
      <svg
        viewBox="0 0 640 248"
        className="block h-auto w-full"
        aria-hidden="true"
      >
        <defs>
          <marker
            id={arrowId}
            viewBox="0 0 8 10"
            refX="7"
            refY="5"
            markerWidth="8"
            markerHeight="10"
            markerUnits="userSpaceOnUse"
            orient="auto"
          >
            <path d="M1 1 L7 5 L1 9" style={wireStyle} />
          </marker>
        </defs>

        {/* Direct boundary */}
        <rect
          x={4}
          y={6}
          width={144}
          height={110}
          rx={2}
          style={boundaryStyle}
        />
        <text x={16} y={26} style={groupLabelStyle}>
          Direct
        </text>
        <RolePill y={36} label="Org role" />
        <RolePill y={74} label="Project role" />

        {/* Groups boundary */}
        <rect
          x={4}
          y={132}
          width={144}
          height={110}
          rx={2}
          style={boundaryStyle}
        />
        <text x={16} y={152} style={groupLabelStyle}>
          Groups
        </text>
        <RolePill y={162} label="Org roles" />
        <RolePill y={200} label="Project roles" />

        {/* Direct -> Override wires */}
        <path
          d="M 138 51 H 151 Q 157 51 157 56.5 V 56.5 Q 157 62 163 62 H 176"
          style={wireStyle}
        />
        <path
          d="M 138 89 H 151 Q 157 89 157 83.5 V 83.5 Q 157 78 163 78 H 176"
          style={wireStyle}
        />

        {/* Override gate */}
        <rect x={176} y={44} width={156} height={52} rx={2} style={boxStyle} />
        <text x={254} y={65} textAnchor="middle" style={gateTitleStyle}>
          Project overrides org
        </text>
        <text x={254} y={83} textAnchor="middle" style={gateMetaStyle}>
          can restrict
        </text>

        {/* Override + Groups -> Most permissive wires */}
        <path
          d="M 332 70 H 340 Q 346 70 346 76 V 116 Q 346 122 352 122 H 358"
          style={wireStyle}
        />
        <path
          d="M 138 177 H 332 Q 338 177 338 171 V 140 Q 338 134 344 134 H 358"
          style={wireStyle}
        />
        <path
          d="M 138 215 H 340 Q 346 215 346 209 V 152 Q 346 146 352 146 H 358"
          style={wireStyle}
        />

        {/* Most permissive gate */}
        <rect x={358} y={108} width={136} height={52} rx={2} style={boxStyle} />
        <text x={426} y={129} textAnchor="middle" style={gateTitleStyle}>
          + Most permissive
        </text>
        <text x={426} y={147} textAnchor="middle" style={gateMetaStyle}>
          only adds
        </text>

        {/* Final arrow -> Effective access */}
        <line
          x1={494}
          y1={134}
          x2={511}
          y2={134}
          style={wireStyle}
          markerEnd={`url(#${arrowId})`}
        />

        {/* Effective access output */}
        <rect
          x={512}
          y={108}
          width={124}
          height={52}
          rx={2}
          style={{ ...boxStyle, filter: raisedShadow }}
        />
        <rect
          x={518}
          y={122}
          width={112}
          height={24}
          rx={1}
          style={{ fill: "var(--surface-cta-primary)" }}
        />
        <text
          x={574}
          y={138.5}
          textAnchor="middle"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 13,
            fontWeight: 600,
            fill: "var(--text-primary)",
          }}
        >
          Effective access
        </text>
      </svg>
    </div>
  );
}

function CompactDiagram() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto flex max-w-[380px] flex-col items-center @[560px]/rbac:hidden"
    >
      <div className="w-full border border-dashed border-line-cta bg-surface-bg/60 p-2.5">
        <div className="text-xs font-semibold text-text-primary">Direct</div>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <div className="border border-line-structure bg-surface-bg px-2.5 py-1.5 text-center text-xs text-text-secondary">
            Org role
          </div>
          <div className="border border-line-structure bg-surface-bg px-2.5 py-1.5 text-center text-xs text-text-secondary">
            Project role
          </div>
        </div>
        <div className="mt-2 border border-line-structure bg-surface-bg px-2.5 py-1.5 text-center">
          <div className="text-xs font-semibold text-text-primary">
            Project overrides org
          </div>
          <div className="mt-0.5 font-mono text-[10.5px] leading-none text-text-secondary">
            can restrict
          </div>
        </div>
      </div>

      <div className="relative flex h-6 w-full items-center justify-center text-line-cta">
        <div className="h-full border-l border-current" />
        <span className="absolute flex h-4 w-4 items-center justify-center border border-line-structure bg-surface-bg font-mono text-[11px] font-medium leading-none text-text-primary">
          +
        </span>
      </div>

      <div className="w-full border border-dashed border-line-cta bg-surface-bg/60 p-2.5">
        <div className="text-xs font-semibold text-text-primary">Groups</div>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <div className="border border-line-structure bg-surface-bg px-2.5 py-1.5 text-center text-xs text-text-secondary">
            Org roles
          </div>
          <div className="border border-line-structure bg-surface-bg px-2.5 py-1.5 text-center text-xs text-text-secondary">
            Project roles
          </div>
        </div>
      </div>

      <div className="flex h-4 w-full items-center justify-center text-line-cta">
        <div className="h-full border-l border-current" />
      </div>

      <div className="w-full border border-line-structure bg-surface-bg px-3 py-2 text-center">
        <div className="text-xs font-semibold text-text-primary">
          + Most permissive
        </div>
        <div className="mt-0.5 font-mono text-[10.5px] leading-none text-text-secondary">
          only adds
        </div>
      </div>

      <div className="flex flex-col items-center text-line-cta">
        <div className="h-4 border-l border-current" />
        <svg width="10" height="6" viewBox="0 0 10 6" className="-mt-px">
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

      <div className="w-full border border-line-structure bg-surface-bg px-3 py-2.5 text-center">
        <span className="inline-block bg-surface-cta-primary px-2 py-0.5 text-xs font-semibold text-text-primary">
          Effective access
        </span>
      </div>
    </div>
  );
}

export function RbacAccessDiagram() {
  const uid = useId().replace(/:/g, "");
  return (
    <CornerBox withStripes className="my-6 p-4 sm:p-5">
      <figure className="not-prose @container/rbac m-0 text-left">
        <WideDiagram arrowId={`rbac-arrow-${uid}`} />
        <CompactDiagram />
        <figcaption className="sr-only">
          For direct user roles, a project role overrides the user&apos;s
          organization role and can restrict access. Group organization roles,
          group project roles, and the resolved direct role combine by the most
          permissive rule and only add permissions to produce effective access.
        </figcaption>
      </figure>
    </CornerBox>
  );
}
