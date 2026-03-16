import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { PIICategory, ScanResult } from "@/lib/piiDetector";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  Trash2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

interface HistoryPanelProps {
  history: ScanResult[];
  onClear: () => void;
}

const CATEGORY_COLORS: Record<PIICategory, string> = {
  personal: "bg-blue-500/20 text-blue-300 border-blue-500/40",
  financial: "bg-red-500/20 text-red-300 border-red-500/40",
  government_id: "bg-orange-500/20 text-orange-300 border-orange-500/40",
  network: "bg-purple-500/20 text-purple-300 border-purple-500/40",
  credentials: "bg-yellow-500/20 text-yellow-300 border-yellow-500/40",
  location: "bg-green-500/20 text-green-300 border-green-500/40",
};

function formatDate(d: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function getCategoryBreakdown(result: ScanResult): Record<PIICategory, number> {
  const breakdown = {} as Record<PIICategory, number>;
  for (const entity of result.entities) {
    breakdown[entity.category] = (breakdown[entity.category] || 0) + 1;
  }
  return breakdown;
}

export default function HistoryPanel({ history, onClear }: HistoryPanelProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (history.length === 0) {
    return (
      <div
        data-ocid="history.empty_state"
        className="flex flex-col items-center justify-center py-20 gap-4 text-center"
      >
        <div className="w-16 h-16 rounded-full bg-muted/40 flex items-center justify-center">
          <Clock className="h-7 w-7 text-muted-foreground" />
        </div>
        <div>
          <p className="font-semibold text-foreground/70">
            No scan history yet
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            Scans will appear here after you analyze text.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">
          {history.length} scan{history.length === 1 ? "" : "s"} in history
        </span>
        <Button
          data-ocid="history.clear_button"
          variant="outline"
          size="sm"
          onClick={onClear}
          className="border-border text-muted-foreground hover:text-destructive hover:border-destructive/50 text-xs"
        >
          <Trash2 className="mr-1.5 h-3 w-3" />
          Clear History
        </Button>
      </div>

      <ScrollArea className="max-h-[600px]">
        <div className="space-y-3 pr-2">
          {history.map((result, i) => {
            const isExpanded = expandedId === result.id;
            const breakdown = getCategoryBreakdown(result);
            const ocid = i < 2 ? `history.item.${i + 1}` : undefined;

            return (
              <motion.div
                key={result.id}
                data-ocid={ocid}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04, duration: 0.3 }}
                className="rounded-lg border border-border bg-card overflow-hidden"
              >
                <button
                  type="button"
                  className="w-full text-left p-4 hover:bg-muted/20 transition-colors"
                  onClick={() => setExpandedId(isExpanded ? null : result.id)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5">
                        <Clock className="h-3 w-3 text-muted-foreground shrink-0" />
                        <span className="text-xs text-muted-foreground">
                          {formatDate(result.timestamp)}
                        </span>
                      </div>
                      <p className="text-sm text-foreground/80 mono truncate">
                        {result.originalText.slice(0, 80)}
                        {result.originalText.length > 80 ? "..." : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1">
                        {result.entities.length > 0 ? (
                          <>
                            <AlertCircle className="h-3.5 w-3.5 text-yellow-400" />
                            <span className="text-xs font-semibold text-yellow-300">
                              {result.entities.length}
                            </span>
                          </>
                        ) : (
                          <span className="text-xs text-emerald-400">
                            Clean
                          </span>
                        )}
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  </div>
                  {Object.keys(breakdown).length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {(
                        Object.entries(breakdown) as [PIICategory, number][]
                      ).map(([cat, count]) => (
                        <Badge
                          key={cat}
                          variant="outline"
                          className={`text-xs ${CATEGORY_COLORS[cat]}`}
                        >
                          {cat.replace("_", " ")}: {count}
                        </Badge>
                      ))}
                    </div>
                  )}
                </button>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden border-t border-border"
                    >
                      <div className="p-4 space-y-3">
                        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Entities Detected
                        </h4>
                        {result.entities.length === 0 ? (
                          <p className="text-sm text-muted-foreground">
                            No entities found.
                          </p>
                        ) : (
                          <div className="space-y-1.5">
                            {result.entities.map((entity) => (
                              <div
                                key={`${entity.type}-${entity.start}`}
                                className="flex items-center gap-2 text-xs"
                              >
                                <Badge
                                  variant="outline"
                                  className={`${CATEGORY_COLORS[entity.category]} text-xs shrink-0`}
                                >
                                  {entity.type}
                                </Badge>
                                <span className="mono text-muted-foreground truncate">
                                  {entity.value}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
