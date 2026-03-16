import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  type PIICategory,
  type ScanResult,
  detectPII,
} from "@/lib/piiDetector";
import {
  AlertTriangle,
  CheckCircle,
  Copy,
  Download,
  FileText,
  Loader2,
  RotateCcw,
  Shield,
  Upload,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import PIIHighlighter from "./PIIHighlighter";

interface TextScannerProps {
  onScanComplete: (result: ScanResult) => void;
}

const CATEGORY_COLORS: Record<PIICategory, string> = {
  personal: "bg-blue-500/20 text-blue-300 border-blue-500/40",
  financial: "bg-red-500/20 text-red-300 border-red-500/40",
  government_id: "bg-orange-500/20 text-orange-300 border-orange-500/40",
  network: "bg-purple-500/20 text-purple-300 border-purple-500/40",
  credentials: "bg-yellow-500/20 text-yellow-300 border-yellow-500/40",
  location: "bg-green-500/20 text-green-300 border-green-500/40",
};

const CONFIDENCE_COLORS = {
  high: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  medium: "bg-yellow-500/20 text-yellow-300 border-yellow-500/40",
  low: "bg-zinc-500/20 text-zinc-300 border-zinc-500/40",
};

export default function TextScanner({ onScanComplete }: TextScannerProps) {
  const [inputText, setInputText] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [maskingOn, setMaskingOn] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleScan = async () => {
    if (!inputText.trim()) {
      toast.error("Please enter some text to scan.");
      return;
    }
    setIsScanning(true);
    setResult(null);
    await new Promise((r) => setTimeout(r, 800));
    const scanResult = detectPII(inputText);
    setResult(scanResult);
    onScanComplete(scanResult);
    setIsScanning(false);
    toast.success(
      `Scan complete — ${scanResult.entities.length} entities found.`,
    );
  };

  const handleClear = () => {
    setInputText("");
    setResult(null);
    setMaskingOn(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase();
    const rawText = await file.text();
    let parsed = rawText;
    if (ext === "csv") {
      parsed = rawText
        .split("\n")
        .map((line) => line.split(",").join(" "))
        .join("\n");
    } else if (ext === "json") {
      try {
        parsed = JSON.stringify(JSON.parse(rawText), null, 2);
      } catch {
        parsed = rawText;
      }
    }
    setInputText(parsed);
    toast.success(`File "${file.name}" loaded.`);
    e.target.value = "";
  };

  const handleCopyMasked = () => {
    if (result) {
      navigator.clipboard.writeText(result.maskedText);
      toast.success("Masked text copied to clipboard.");
    }
  };

  const handleExportJSON = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pii-scan-${result.id.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("JSON exported.");
  };

  const uniqueTypes = result ? Object.keys(result.stats).length : 0;

  return (
    <div className="space-y-6">
      {/* Input area */}
      <div className="space-y-3">
        <Textarea
          data-ocid="scanner.textarea"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Paste text here to scan for PII... (names, emails, phone numbers, IDs, credentials)"
          className="min-h-[180px] resize-y mono text-sm bg-muted/50 border-border focus:border-primary/60 placeholder:text-muted-foreground/50 leading-relaxed"
        />
        <div className="flex flex-wrap gap-3 items-center">
          <Button
            data-ocid="scanner.submit_button"
            onClick={handleScan}
            disabled={isScanning || !inputText.trim()}
            className="bg-primary text-primary-foreground hover:bg-primary/90 glow-primary font-semibold px-6"
          >
            {isScanning ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Scanning...
              </>
            ) : (
              <>
                <Shield className="mr-2 h-4 w-4" />
                Scan for PII
              </>
            )}
          </Button>
          <Button
            data-ocid="scanner.secondary_button"
            variant="outline"
            onClick={handleClear}
            className="border-border text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Clear
          </Button>
          <Button
            data-ocid="scanner.upload_button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            className="border-border text-muted-foreground hover:text-foreground"
          >
            <Upload className="mr-2 h-4 w-4" />
            Upload File
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.csv,.json"
            onChange={handleFileUpload}
            className="hidden"
          />
          <span className="text-xs text-muted-foreground">.txt .csv .json</span>
        </div>
      </div>

      {/* Loading state */}
      <AnimatePresence>
        {isScanning && (
          <motion.div
            data-ocid="scanner.loading_state"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-3 p-4 rounded-lg bg-muted/50 border border-border"
          >
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <div>
              <p className="text-sm font-medium">Analyzing text...</p>
              <p className="text-xs text-muted-foreground">
                Running regex + heuristic detection
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results */}
      <AnimatePresence>
        {result && !isScanning && (
          <motion.div
            data-ocid="scanner.success_state"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="space-y-5"
          >
            {/* Summary bar */}
            <div className="flex flex-wrap gap-3 items-center p-4 rounded-lg bg-muted/30 border border-border">
              {result.entities.length > 0 ? (
                <>
                  <AlertTriangle className="h-4 w-4 text-yellow-400 shrink-0" />
                  <span className="text-sm font-semibold text-foreground">
                    {result.entities.length} PII entit
                    {result.entities.length === 1 ? "y" : "ies"} found across{" "}
                    {uniqueTypes} type{uniqueTypes === 1 ? "" : "s"}
                  </span>
                  <div className="flex flex-wrap gap-1 ml-auto">
                    {Object.entries(result.stats).map(([type, count]) => (
                      <Badge
                        key={type}
                        variant="outline"
                        className="text-xs text-muted-foreground"
                      >
                        {type}: {count}
                      </Badge>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span className="text-sm font-semibold text-emerald-300">
                    No PII detected in this text.
                  </span>
                </>
              )}
            </div>

            {/* Highlighted text */}
            <div className="rounded-lg border border-border bg-muted/20 p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-foreground">
                  Text Analysis
                </h3>
                <div className="flex items-center gap-2">
                  <Label
                    htmlFor="masking-toggle"
                    className="text-xs text-muted-foreground"
                  >
                    Mask PII
                  </Label>
                  <Switch
                    id="masking-toggle"
                    data-ocid="scanner.masking_toggle"
                    checked={maskingOn}
                    onCheckedChange={setMaskingOn}
                  />
                </div>
              </div>
              <ScrollArea className="max-h-64">
                <PIIHighlighter
                  text={result.originalText}
                  entities={result.entities}
                  masked={maskingOn}
                />
              </ScrollArea>
            </div>

            {/* Action buttons */}
            {result.entities.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {maskingOn && (
                  <Button
                    data-ocid="scanner.copy_button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopyMasked}
                    className="border-border text-muted-foreground hover:text-foreground text-xs"
                  >
                    <Copy className="mr-1.5 h-3 w-3" />
                    Copy Masked Text
                  </Button>
                )}
                <Button
                  data-ocid="scanner.export_button"
                  variant="outline"
                  size="sm"
                  onClick={handleExportJSON}
                  className="border-border text-muted-foreground hover:text-foreground text-xs"
                >
                  <Download className="mr-1.5 h-3 w-3" />
                  Export JSON
                </Button>
              </div>
            )}

            {/* Entities table */}
            {result.entities.length > 0 && (
              <div className="rounded-lg border border-border overflow-hidden">
                <div className="px-4 py-3 bg-muted/30 border-b border-border flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold">Detected Entities</h3>
                </div>
                <ScrollArea className="max-h-80">
                  <Table data-ocid="scanner.results_table">
                    <TableHeader>
                      <TableRow className="border-border hover:bg-transparent">
                        <TableHead className="text-muted-foreground text-xs">
                          #
                        </TableHead>
                        <TableHead className="text-muted-foreground text-xs">
                          Type
                        </TableHead>
                        <TableHead className="text-muted-foreground text-xs">
                          Category
                        </TableHead>
                        <TableHead className="text-muted-foreground text-xs">
                          Value
                        </TableHead>
                        <TableHead className="text-muted-foreground text-xs">
                          Confidence
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {result.entities.map((entity, i) => (
                        <TableRow
                          key={`${entity.type}-${entity.start}`}
                          data-ocid={
                            i < 2 ? `scanner.results.item.${i + 1}` : undefined
                          }
                          className="border-border hover:bg-muted/20"
                        >
                          <TableCell className="text-muted-foreground text-xs mono">
                            {i + 1}
                          </TableCell>
                          <TableCell className="text-sm font-medium">
                            {entity.type}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={`text-xs ${CATEGORY_COLORS[entity.category]}`}
                            >
                              {entity.category.replace("_", " ")}
                            </Badge>
                          </TableCell>
                          <TableCell className="mono text-xs max-w-[200px] truncate">
                            {maskingOn ? entity.maskedValue : entity.value}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={`text-xs ${CONFIDENCE_COLORS[entity.confidence]}`}
                            >
                              {entity.confidence}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
