import type { ReactNode } from "react";
import styles from "./AiGatewayDiagram.module.css";

export function AiGatewayDiagramFigure({
  ariaLabel,
  desktop,
  children,
}: {
  ariaLabel: string;
  desktop: ReactNode;
  children: ReactNode;
}) {
  return (
    <figure className={`not-prose ${styles.figure}`}>
      <div className={styles.desktop}>{desktop}</div>
      <div className={styles.mobile} role="group" aria-label={ariaLabel}>
        {children}
      </div>
    </figure>
  );
}

function Card({
  title,
  highlight,
  raised,
  children,
}: {
  title: string;
  highlight?: boolean;
  raised?: boolean;
  children?: ReactNode;
}) {
  const titleClass = highlight
    ? styles.highlightTitle
    : raised
      ? styles.cardTitle
      : styles.title;

  return (
    <div className={`${styles.card} ${raised ? styles.raised : ""}`}>
      <div className={titleClass}>{title}</div>
      {children}
    </div>
  );
}

function Connector({ label, dashed }: { label: string; dashed?: boolean }) {
  return (
    <div
      className={`${styles.connector} ${dashed ? styles.dashedConnector : ""}`}
    >
      <span className={styles.rail} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

function LangfuseBoundary({ children }: { children: ReactNode }) {
  return (
    <div className={styles.boundary}>
      <div className={styles.boundaryHeader}>
        <img
          src="/langfuse-icon.svg"
          alt=""
          width={16}
          height={16}
          className={styles.icon}
        />
        Langfuse
      </div>
      {children}
    </div>
  );
}

const gatewayBullets = (
  <ul className={styles.bullets}>
    <li>Authorize user with gateway key</li>
    <li>Route to model provider or MCP server with upstream credentials</li>
  </ul>
);

function TracingCard() {
  return (
    <Card title="Langfuse tracing" raised>
      <p className={styles.body}>
        Capture request data (different tracing options)
      </p>
    </Card>
  );
}

function UpstreamCards() {
  return (
    <div className={styles.clients}>
      <Card title="Model providers">
        <p className={styles.meta}>OpenAI, Anthropic, …</p>
      </Card>
      <Card title="MCP servers">
        <p className={styles.meta}>GitHub, Linear, custom, …</p>
      </Card>
    </div>
  );
}

export function AiGatewayArchitectureMobile() {
  return (
    <>
      <div className={styles.clients}>
        <Card title="Coding agent" />
        <Card title="AI application" />
      </div>
      <ul className={styles.details}>
        <li>Authenticate with gateway key</li>
        <li>Send model or MCP request</li>
      </ul>
      <Connector label="Request / response" />
      <LangfuseBoundary>
        <Card title="AI gateway" highlight raised>
          {gatewayBullets}
        </Card>
        <Connector label="Capture request data" dashed />
        <TracingCard />
      </LangfuseBoundary>
      <Connector label="Model API request or MCP tool call / response" />
      <UpstreamCards />
    </>
  );
}
