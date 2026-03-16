import { Toaster } from "@/components/ui/sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Activity, Eye, Shield } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import HistoryPanel from "./components/HistoryPanel";
import TextScanner from "./components/TextScanner";
import { type ScanResult, parseScanResultDates } from "./lib/piiDetector";

const STORAGE_KEY = "pii-scan-history";

function loadHistory(): ScanResult[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return parseScanResultDates(JSON.parse(raw));
  } catch {
    return [];
  }
}

function saveHistory(history: ScanResult[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, 100)));
}

function getTodayCount(history: ScanResult[]): number {
  const today = new Date();
  return history.filter((r) => {
    const d = new Date(r.timestamp);
    return (
      d.getFullYear() === today.getFullYear() &&
      d.getMonth() === today.getMonth() &&
      d.getDate() === today.getDate()
    );
  }).length;
}

function getTodayEntities(history: ScanResult[]): number {
  const today = new Date();
  return history
    .filter((r) => {
      const d = new Date(r.timestamp);
      return (
        d.getFullYear() === today.getFullYear() &&
        d.getMonth() === today.getMonth() &&
        d.getDate() === today.getDate()
      );
    })
    .reduce((sum, r) => sum + r.entities.length, 0);
}

export default function App() {
  const [history, setHistory] = useState<ScanResult[]>(loadHistory);
  const [activeTab, setActiveTab] = useState("scan");

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  const handleScanComplete = (result: ScanResult) => {
    setHistory((prev) => [result, ...prev]);
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  const todayScans = getTodayCount(history);
  const todayEntities = getTodayEntities(history);

  return (
    <div className="min-h-screen bg-background scan-grid">
      <Toaster />

      {/* Header */}
      <header className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-center gap-3"
          >
            <div className="w-9 h-9 rounded-lg bg-primary/20 border border-primary/40 flex items-center justify-center">
              <Shield className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-foreground leading-none">
                AI Privacy
                <span className="text-primary"> / PII</span> Detector
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Detect & redact sensitive data
              </p>
            </div>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="hidden sm:flex items-center gap-4"
          >
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Activity className="h-3.5 w-3.5 text-primary" />
              <span>
                <span className="text-foreground font-semibold">
                  {todayScans}
                </span>{" "}
                scans today
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Eye className="h-3.5 w-3.5 text-yellow-400" />
              <span>
                <span className="text-foreground font-semibold">
                  {todayEntities}
                </span>{" "}
                entities found
              </span>
            </div>
          </motion.div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
        >
          {/* Hero */}
          <div className="mb-8 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
              Protect Sensitive Data
            </h2>
            <p className="text-muted-foreground text-sm sm:text-base max-w-xl mx-auto">
              Scan text and files for Personally Identifiable Information —
              names, IDs, credentials, and more. Detect, highlight, and redact
              in seconds.
            </p>
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="w-full mb-6 bg-muted/40 border border-border p-1">
              <TabsTrigger
                data-ocid="nav.scan_tab"
                value="scan"
                className="flex-1 data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm text-muted-foreground"
              >
                <Shield className="mr-1.5 h-4 w-4" />
                Scan Text
              </TabsTrigger>
              <TabsTrigger
                data-ocid="nav.history_tab"
                value="history"
                className="flex-1 data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm text-muted-foreground"
              >
                <Activity className="mr-1.5 h-4 w-4" />
                History
                {history.length > 0 && (
                  <span className="ml-1.5 text-xs bg-primary/20 text-primary px-1.5 py-0.5 rounded-full">
                    {history.length}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="scan" className="mt-0">
              <div className="rounded-xl border border-border bg-card/60 backdrop-blur-sm p-6">
                <TextScanner onScanComplete={handleScanComplete} />
              </div>
            </TabsContent>

            <TabsContent value="history" className="mt-0">
              <div className="rounded-xl border border-border bg-card/60 backdrop-blur-sm p-6">
                <HistoryPanel history={history} onClear={handleClearHistory} />
              </div>
            </TabsContent>
          </Tabs>

          {/* Category legend */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.5 }}
            className="mt-8 p-4 rounded-lg border border-border bg-muted/20"
          >
            <p className="text-xs text-muted-foreground mb-3 font-semibold uppercase tracking-wider">
              Detection Categories
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  [
                    "personal",
                    "bg-blue-500/20 text-blue-300 border-blue-500/40",
                    "Personal (Name, Email, Phone)",
                  ],
                  [
                    "financial",
                    "bg-red-500/20 text-red-300 border-red-500/40",
                    "Financial (Credit Card, Bank)",
                  ],
                  [
                    "government_id",
                    "bg-orange-500/20 text-orange-300 border-orange-500/40",
                    "Gov ID (Aadhaar, PAN, Passport)",
                  ],
                  [
                    "network",
                    "bg-purple-500/20 text-purple-300 border-purple-500/40",
                    "Network (IP, URL)",
                  ],
                  [
                    "credentials",
                    "bg-yellow-500/20 text-yellow-300 border-yellow-500/40",
                    "Credentials (API Key, Password)",
                  ],
                  [
                    "location",
                    "bg-green-500/20 text-green-300 border-green-500/40",
                    "Location",
                  ],
                ] as const
              ).map(([, color, label]) => (
                <span
                  key={label}
                  className={`inline-flex items-center px-2.5 py-1 rounded-full border text-xs font-medium ${color}`}
                >
                  {label}
                </span>
              ))}
            </div>
          </motion.div>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border mt-12 py-6">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()}. Built with ❤️ using{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            caffeine.ai
          </a>
        </div>
      </footer>
    </div>
  );
}
