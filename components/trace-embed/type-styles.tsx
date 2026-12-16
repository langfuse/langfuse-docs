import {
  Bot,
  CircleDot,
  Database,
  Fan,
  FileSearch,
  Link2,
  ListTree,
  MoveHorizontal,
  ShieldCheck,
  SquareCheck,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type TypeStyle = { icon: LucideIcon; text: string; bar: string };

const SPAN: TypeStyle = {
  icon: MoveHorizontal,
  text: "text-muted-blue",
  bar: "bg-muted-blue/25 border-muted-blue/70",
};

const TYPE_STYLES: Record<string, TypeStyle> = {
  TRACE: { ...SPAN, icon: ListTree, text: "text-muted-green" },
  SPAN,
  GENERATION: {
    icon: Fan,
    text: "text-muted-magenta",
    bar: "bg-muted-magenta/25 border-muted-magenta/80",
  },
  EVENT: {
    icon: CircleDot,
    text: "text-muted-green",
    bar: "bg-muted-green/25 border-muted-green/80",
  },
  AGENT: { ...SPAN, icon: Bot, text: "text-text-code-pink" },
  TOOL: { ...SPAN, icon: Wrench, text: "text-text-code-orange" },
  CHAIN: { ...SPAN, icon: Link2 },
  RETRIEVER: { ...SPAN, icon: FileSearch, text: "text-text-code-blue" },
  EVALUATOR: { ...SPAN, icon: SquareCheck, text: "text-muted-green" },
  EMBEDDING: { ...SPAN, icon: Database, text: "text-text-code-blue" },
  GUARDRAIL: { ...SPAN, icon: ShieldCheck, text: "text-text-code-orange" },
};

export function typeStyle(type: string): TypeStyle {
  return TYPE_STYLES[type] ?? SPAN;
}

export function TypeIcon({
  type,
  className,
}: {
  type: string;
  className?: string;
}) {
  const { icon: Icon, text } = typeStyle(type);
  return (
    <Icon
      aria-hidden
      className={cn("size-3.5 shrink-0", text, className)}
      strokeWidth={2}
    />
  );
}
