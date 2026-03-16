import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { PIICategory, PIIEntity } from "@/lib/piiDetector";
import { useState } from "react";

interface PIIHighlighterProps {
  text: string;
  entities: PIIEntity[];
  masked?: boolean;
}

const CATEGORY_LABEL: Record<PIICategory, string> = {
  personal: "Personal",
  financial: "Financial",
  government_id: "Gov ID",
  network: "Network",
  credentials: "Credentials",
  location: "Location",
};

export default function PIIHighlighter({
  text,
  entities,
  masked = false,
}: PIIHighlighterProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (entities.length === 0 || masked) {
    const displayText = masked
      ? (() => {
          let result = "";
          let c = 0;
          for (const e of entities) {
            result += text.slice(c, e.start);
            result += e.maskedValue;
            c = e.end;
          }
          result += text.slice(c);
          return result;
        })()
      : text;
    return (
      <div className="mono text-sm whitespace-pre-wrap text-foreground/80 leading-relaxed">
        {displayText}
      </div>
    );
  }

  type Segment =
    | { kind: "text"; content: string; key: string }
    | { kind: "entity"; entity: PIIEntity; index: number; key: string };

  const segments: Segment[] = [];
  let cursor = 0;

  for (let i = 0; i < entities.length; i++) {
    const entity = entities[i];
    if (entity.start > cursor) {
      segments.push({
        kind: "text",
        content: text.slice(cursor, entity.start),
        key: `text-${cursor}`,
      });
    }
    segments.push({
      kind: "entity",
      entity,
      index: i,
      key: `entity-${entity.start}`,
    });
    cursor = entity.end;
  }
  if (cursor < text.length) {
    segments.push({
      kind: "text",
      content: text.slice(cursor),
      key: `text-${cursor}`,
    });
  }

  return (
    <TooltipProvider delayDuration={100}>
      <div className="mono text-sm whitespace-pre-wrap leading-relaxed">
        {segments.map((seg) => {
          if (seg.kind === "text") {
            return (
              <span key={seg.key} className="text-foreground/80">
                {seg.content}
              </span>
            );
          }
          const { entity, index } = seg;
          const catClass = `pii-${entity.category}`;
          return (
            <Tooltip key={seg.key}>
              <TooltipTrigger asChild>
                <span
                  className={`${catClass} inline cursor-pointer rounded-sm px-0.5 transition-all duration-150 ${
                    hoveredIdx === index ? "opacity-100" : "opacity-90"
                  }`}
                  onMouseEnter={() => setHoveredIdx(index)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  {entity.value}
                </span>
              </TooltipTrigger>
              <TooltipContent
                side="top"
                className="bg-card border border-border text-xs max-w-xs"
              >
                <div className="space-y-1">
                  <div className="font-semibold text-foreground">
                    {entity.type}
                  </div>
                  <div className="text-muted-foreground">
                    {CATEGORY_LABEL[entity.category]}
                  </div>
                  <div className="text-muted-foreground text-mono">
                    {entity.value}
                  </div>
                  <div className="capitalize text-xs opacity-70">
                    Confidence: {entity.confidence}
                  </div>
                </div>
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </TooltipProvider>
  );
}
