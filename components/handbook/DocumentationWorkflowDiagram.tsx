// Parallel workflow diagram for /handbook/product-engineering/playbooks/documentation:
// compares how an engineer and coding agent ship a code change (shaping the product
// experience) with how a coding agent and human author iterate on the resulting docs
// change (shaping how users feel when looking something up about Langfuse).
// Keep labels in sync with renderDocumentationWorkflowDiagram in
// lib/markdown-component-renderers.js.

import { CornerBox } from "@/components/ui";
import styles from "./DocumentationWorkflowDiagram.module.css";

const ARIA_LABEL =
  "Documentation is product: an engineer and a coding agent iterate to ship a code change, which shapes the product experience for users and triggers a docs update. A coding agent applies .agents/ rules while the human author exercises final judgment to ship the docs change, which shapes how users feel when looking something up about Langfuse.";

const sectionLabelStyle = {
  fontFamily: "var(--font-mono)",
  fontSize: 11.5,
  fill: "var(--text-tertiary)",
} as const;

const actorTitleStyle = {
  fontFamily: "var(--font-sans)",
  fontWeight: 500,
  fontSize: 13.5,
  fill: "var(--text-primary)",
} as const;

const actorTitleStrongStyle = {
  fontFamily: "var(--font-sans)",
  fontWeight: 600,
  fontSize: 13.5,
  fill: "var(--text-primary)",
} as const;

const artifactTitleStyle = {
  fontFamily: "var(--font-sans)",
  fontWeight: 600,
  fontSize: 15,
  fill: "var(--text-primary)",
} as const;

const captionStyle = {
  fontFamily: "var(--font-sans)",
  fontSize: 12.5,
  fill: "var(--text-secondary)",
} as const;

const monoSubStyle = {
  fontFamily: "var(--font-mono)",
  fontSize: 11,
  fill: "var(--text-tertiary)",
} as const;

const subStyle = {
  fontFamily: "var(--font-sans)",
  fontSize: 11.5,
  fill: "var(--text-secondary)",
} as const;

const boxStyle = {
  fill: "var(--surface-bg)",
  stroke: "var(--line-structure)",
  strokeWidth: 1,
} as const;

const solidLine = {
  fill: "none",
  stroke: "var(--line-cta)",
  strokeWidth: 1.25,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const dashedLine = {
  fill: "none",
  stroke: "var(--text-tertiary)",
  strokeWidth: 1.25,
  strokeDasharray: "4 4",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const cardShadow =
  "drop-shadow(-1px 2px 5px rgba(0, 0, 0, 0.04)) drop-shadow(-4px 8px 9px rgba(0, 0, 0, 0.03))";

function SvgAgentIcon({ x, y }: { x: number; y: number }) {
  return (
    <g
      transform={`translate(${x}, ${y})`}
      fill="none"
      style={{ stroke: "var(--text-secondary)" }}
      strokeWidth={1.25}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 1.75v2.25M6.25 1.75h3.5" />
      <rect x="2.25" y="4" width="11.5" height="9.25" rx="2" />
      <circle
        cx="5.75"
        cy="8"
        r="0.9"
        style={{ fill: "var(--text-secondary)", stroke: "none" }}
      />
      <circle
        cx="10.25"
        cy="8"
        r="0.9"
        style={{ fill: "var(--text-secondary)", stroke: "none" }}
      />
      <path d="M5.5 10.75h5" />
    </g>
  );
}

function SvgUserIcon({ x, y }: { x: number; y: number }) {
  return (
    <g
      transform={`translate(${x}, ${y})`}
      fill="none"
      style={{ stroke: "var(--text-secondary)" }}
      strokeWidth={1.25}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="8" cy="5.25" r="2.75" />
      <path d="M3 13.75c0-2.5 2.24-4.25 5-4.25s5 1.75 5 4.25" />
    </g>
  );
}

function HtmlAgentIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={styles.icon}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.25}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 1.75v2.25M6.25 1.75h3.5" />
      <rect x="2.25" y="4" width="11.5" height="9.25" rx="2" />
      <circle cx="5.75" cy="8" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="10.25" cy="8" r="0.9" fill="currentColor" stroke="none" />
      <path d="M5.5 10.75h5" />
    </svg>
  );
}

function HtmlUserIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={styles.icon}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.25}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="8" cy="5.25" r="2.75" />
      <path d="M3 13.75c0-2.5 2.24-4.25 5-4.25s5 1.75 5 4.25" />
    </svg>
  );
}

function DocumentationWorkflowMobile() {
  return (
    <>
      <div className={styles.stage}>
        <div className={styles.stageLabel}>Product</div>
        <div className={styles.loopPair}>
          <div className={styles.card}>
            <div className={styles.actorRow}>
              <img
                src="/langfuse-icon.svg"
                alt=""
                width={15}
                height={15}
                className={styles.icon}
              />
              <span className={styles.actorTitle}>Engineer</span>
            </div>
          </div>
          <span className={styles.loopIcon} aria-hidden="true">
            ⇄
          </span>
          <div className={styles.card}>
            <div className={styles.actorRow}>
              <HtmlAgentIcon />
              <span className={styles.actorTitle}>Coding agent</span>
            </div>
          </div>
        </div>
        <div className={styles.connector} aria-hidden="true">
          <span className={styles.rail} />
        </div>
        <div className={`${styles.card} ${styles.artifactCard}`}>
          <span className={styles.artifactTitle}>Code change</span>
        </div>
        <div className={styles.connector}>
          <span className={styles.rail} aria-hidden="true" />
          <span>Shapes product experience</span>
        </div>
        <div className={styles.card}>
          <div className={`${styles.actorRow} ${styles.userRow}`}>
            <HtmlUserIcon />
            <span className={styles.actorTitle}>User</span>
          </div>
        </div>
      </div>

      <div
        className={`${styles.connector} ${styles.connectorMono} ${styles.dashedConnector}`}
      >
        <span className={styles.rail} aria-hidden="true" />
        <span>update docs</span>
      </div>

      <div className={styles.stage}>
        <div className={styles.stageLabel}>Documentation</div>
        <div className={styles.loopPair}>
          <div className={styles.card}>
            <div className={styles.actorRow}>
              <HtmlAgentIcon />
              <span className={styles.actorTitle}>Coding agent</span>
            </div>
            <span className={styles.actorMetaMono}>.agents/ rules</span>
          </div>
          <span className={styles.loopIcon} aria-hidden="true">
            ⇄
          </span>
          <div className={`${styles.card} ${styles.authorCard}`}>
            <div className={styles.actorRow}>
              <img
                src="/langfuse-icon.svg"
                alt=""
                width={15}
                height={15}
                className={styles.icon}
              />
              <span className={styles.actorTitleStrong}>Human author</span>
            </div>
            <span className={styles.actorMeta}>Final judgment</span>
          </div>
        </div>
        <div className={styles.connector} aria-hidden="true">
          <span className={styles.rail} />
        </div>
        <div className={`${styles.card} ${styles.artifactCard}`}>
          <span className={styles.highlightTitle}>Docs change</span>
        </div>
        <div className={styles.connector}>
          <span className={styles.rail} aria-hidden="true" />
          <span>
            Shapes how users feel when looking something up about Langfuse
          </span>
        </div>
        <div className={styles.card}>
          <div className={`${styles.actorRow} ${styles.userRow}`}>
            <HtmlUserIcon />
            <span className={styles.actorTitle}>User</span>
          </div>
        </div>
      </div>
    </>
  );
}

export function DocumentationWorkflowDiagram() {
  return (
    <CornerBox className={`not-prose ${styles.frame}`}>
      <figure className={styles.figure}>
        <div className={styles.desktop}>
          <svg
            viewBox="0 0 760 368"
            className={styles.diagram}
            role="img"
            aria-label={ARIA_LABEL}
          >
            <defs>
              <marker
                id="doc-workflow-arrow"
                viewBox="0 0 8 10"
                refX="7"
                refY="5"
                markerWidth="8"
                markerHeight="10"
                markerUnits="userSpaceOnUse"
                orient="auto"
              >
                <path
                  d="M1 1 L7 5 L1 9"
                  fill="none"
                  style={{ stroke: "var(--line-cta)" }}
                  strokeWidth="1.25"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </marker>
              <marker
                id="doc-workflow-arrow-muted"
                viewBox="0 0 8 10"
                refX="7"
                refY="5"
                markerWidth="8"
                markerHeight="10"
                markerUnits="userSpaceOnUse"
                orient="auto"
              >
                <path
                  d="M1 1 L7 5 L1 9"
                  fill="none"
                  style={{ stroke: "var(--text-tertiary)" }}
                  strokeWidth="1.25"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </marker>
              <filter
                id="doc-workflow-highlight"
                x="-0.06"
                y="-0.08"
                width="1.12"
                height="1.16"
              >
                <feFlood style={{ floodColor: "var(--surface-cta-primary)" }} />
                <feComposite in="SourceGraphic" operator="over" />
              </filter>
            </defs>

            {/* Column headers */}
            <text x="12" y="18" style={sectionLabelStyle}>
              Product
            </text>
            <text x="432" y="18" style={sectionLabelStyle}>
              Documentation
            </text>

            {/* Left column: Engineer <-> Coding agent loop */}
            <path
              d="M 96 42 Q 168 18 238 40"
              style={solidLine}
              markerEnd="url(#doc-workflow-arrow)"
            />
            <path
              d="M 240 98 Q 168 122 98 100"
              style={solidLine}
              markerEnd="url(#doc-workflow-arrow)"
            />

            <rect
              x="12"
              y="42"
              width="136"
              height="56"
              rx="2"
              style={boxStyle}
            />
            <image
              href="/langfuse-icon.svg"
              x="30"
              y="62"
              width="16"
              height="16"
            />
            <text x="54" y="75" style={actorTitleStyle}>
              Engineer
            </text>

            <rect
              x="188"
              y="42"
              width="140"
              height="56"
              rx="2"
              style={boxStyle}
            />
            <SvgAgentIcon x={203} y={62} />
            <text x="226" y="75" style={actorTitleStyle}>
              Coding agent
            </text>

            {/* Coding agent -> Code change */}
            <line
              x1="268"
              y1="98"
              x2="268"
              y2="154"
              style={solidLine}
              markerEnd="url(#doc-workflow-arrow)"
            />

            <rect
              x="32"
              y="156"
              width="276"
              height="54"
              rx="2"
              style={{ ...boxStyle, filter: cardShadow }}
            />
            <text
              x="170"
              y="188"
              textAnchor="middle"
              style={artifactTitleStyle}
            >
              Code change
            </text>

            {/* Code change -> User */}
            <line x1="170" y1="210" x2="170" y2="242" style={solidLine} />
            <text x="170" y="261" textAnchor="middle" style={captionStyle}>
              Shapes product experience
            </text>
            <line
              x1="170"
              y1="274"
              x2="170"
              y2="308"
              style={solidLine}
              markerEnd="url(#doc-workflow-arrow)"
            />

            <rect
              x="106"
              y="310"
              width="128"
              height="46"
              rx="2"
              style={boxStyle}
            />
            <SvgUserIcon x={136} y={325} />
            <text x="160" y="338" style={actorTitleStyle}>
              User
            </text>

            {/* Bridge: Code change -> update docs -> Docs Coding agent */}
            <path
              d="M 308 183 H 372 Q 380 183 380 175 V 78 Q 380 70 388 70 H 430"
              style={dashedLine}
              markerEnd="url(#doc-workflow-arrow-muted)"
            />
            <rect
              x="334"
              y="116"
              width="92"
              height="26"
              rx="2"
              style={boxStyle}
            />
            <text
              x="380"
              y="133"
              textAnchor="middle"
              style={{ ...monoSubStyle, fill: "var(--text-secondary)" }}
            >
              update docs
            </text>

            {/* Right column: Coding agent <-> Human author loop */}
            <path
              d="M 520 42 Q 592 18 662 40"
              style={solidLine}
              markerEnd="url(#doc-workflow-arrow)"
            />
            <path
              d="M 664 98 Q 592 122 522 100"
              style={solidLine}
              markerEnd="url(#doc-workflow-arrow)"
            />

            <rect
              x="432"
              y="42"
              width="140"
              height="56"
              rx="2"
              style={boxStyle}
            />
            <SvgAgentIcon x={445} y={53} />
            <text x="468" y="66" style={actorTitleStyle}>
              Coding agent
            </text>
            <text x="468" y="84" style={monoSubStyle}>
              .agents/ rules
            </text>

            <rect
              x="612"
              y="42"
              width="136"
              height="56"
              rx="2"
              style={{
                ...boxStyle,
                stroke: "var(--line-cta)",
                filter: cardShadow,
              }}
            />
            <image
              href="/langfuse-icon.svg"
              x="625"
              y="53"
              width="15"
              height="15"
            />
            <text x="646" y="66" style={actorTitleStrongStyle}>
              Human author
            </text>
            <text x="646" y="84" style={subStyle}>
              Final judgment
            </text>

            {/* Human author -> Docs change */}
            <line
              x1="692"
              y1="98"
              x2="692"
              y2="154"
              style={solidLine}
              markerEnd="url(#doc-workflow-arrow)"
            />

            <rect
              x="452"
              y="156"
              width="276"
              height="54"
              rx="2"
              style={{ ...boxStyle, filter: cardShadow }}
            />
            <text
              x="590"
              y="188"
              textAnchor="middle"
              filter="url(#doc-workflow-highlight)"
              style={artifactTitleStyle}
            >
              Docs change
            </text>

            {/* Docs change -> User */}
            <line x1="590" y1="210" x2="590" y2="236" style={solidLine} />
            <text x="590" y="253" textAnchor="middle" style={captionStyle}>
              Shapes how users feel when
            </text>
            <text x="590" y="271" textAnchor="middle" style={captionStyle}>
              looking something up about Langfuse
            </text>
            <line
              x1="590"
              y1="282"
              x2="590"
              y2="308"
              style={solidLine}
              markerEnd="url(#doc-workflow-arrow)"
            />

            <rect
              x="526"
              y="310"
              width="128"
              height="46"
              rx="2"
              style={boxStyle}
            />
            <SvgUserIcon x={556} y={325} />
            <text x="580" y="338" style={actorTitleStyle}>
              User
            </text>
          </svg>
        </div>

        <div className={styles.mobile} role="group" aria-label={ARIA_LABEL}>
          <DocumentationWorkflowMobile />
        </div>
      </figure>
    </CornerBox>
  );
}
