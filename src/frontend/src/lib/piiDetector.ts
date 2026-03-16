export type PIICategory =
  | "personal"
  | "financial"
  | "government_id"
  | "network"
  | "credentials"
  | "location";

export interface PIIEntity {
  type: string;
  category: PIICategory;
  value: string;
  maskedValue: string;
  start: number;
  end: number;
  confidence: "high" | "medium" | "low";
}

export interface ScanResult {
  id: string;
  timestamp: Date;
  originalText: string;
  entities: PIIEntity[];
  maskedText: string;
  stats: { [type: string]: number };
}

interface PatternDef {
  type: string;
  category: PIICategory;
  pattern: RegExp;
  confidence: "high" | "medium" | "low";
}

const PATTERNS: PatternDef[] = [
  {
    type: "Email",
    category: "personal",
    pattern: /\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b/g,
    confidence: "high",
  },
  {
    type: "Phone Number",
    category: "personal",
    pattern:
      /(?:\+91[\s\-]?)?(?:[6-9]\d{9}|\b\d{3}[\s.\-]?\d{3}[\s.\-]?\d{4}\b)/g,
    confidence: "high",
  },
  {
    type: "Aadhaar Number",
    category: "government_id",
    pattern: /\b\d{4}[\s\-]?\d{4}[\s\-]?\d{4}\b/g,
    confidence: "high",
  },
  {
    type: "PAN Number",
    category: "government_id",
    pattern: /\b[A-Z]{5}[0-9]{4}[A-Z]{1}\b/g,
    confidence: "high",
  },
  {
    type: "Passport Number",
    category: "government_id",
    pattern: /\b[A-Z][1-9][0-9]{6}\b/g,
    confidence: "medium",
  },
  {
    type: "SSN",
    category: "government_id",
    pattern: /\b\d{3}-\d{2}-\d{4}\b/g,
    confidence: "high",
  },
  {
    type: "Credit Card",
    category: "financial",
    pattern:
      /\b(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14}|3[47][0-9]{13}|3(?:0[0-5]|[68][0-9])[0-9]{11}|6(?:011|5[0-9]{2})[0-9]{12}|(?:2131|1800|35\d{3})\d{11})\b|\b(?:\d{4}[\s\-]){3}\d{4}\b/g,
    confidence: "high",
  },
  {
    type: "Bank Account",
    category: "financial",
    pattern: /\b\d{9,18}\b/g,
    confidence: "low",
  },
  {
    type: "IFSC Code",
    category: "financial",
    pattern: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g,
    confidence: "high",
  },
  {
    type: "IPv4 Address",
    category: "network",
    pattern:
      /\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\b/g,
    confidence: "high",
  },
  {
    type: "IPv6 Address",
    category: "network",
    pattern:
      /\b(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}\b|\b(?:[0-9a-fA-F]{1,4}:){1,7}:\b/g,
    confidence: "high",
  },
  {
    type: "URL",
    category: "network",
    pattern:
      /https?:\/\/(?:www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b(?:[-a-zA-Z0-9()@:%_+.~#?&/=]*)/g,
    confidence: "high",
  },
  {
    type: "API Key",
    category: "credentials",
    pattern:
      /\b(?:sk-[A-Za-z0-9]{20,}|pk_(?:test|live)_[A-Za-z0-9]{20,}|Bearer\s+[A-Za-z0-9\-._~+/]+=*|[A-Fa-f0-9]{32,}\b)/g,
    confidence: "high",
  },
  {
    type: "Password",
    category: "credentials",
    pattern: /(?:password|passwd|pwd|pass)\s*[=:]+\s*\S+/gi,
    confidence: "high",
  },
  {
    type: "Secret Token",
    category: "credentials",
    pattern: /(?:token|secret|auth_token|access_token)\s*[=:]+\s*\S+/gi,
    confidence: "high",
  },
  {
    type: "Name",
    category: "personal",
    pattern:
      /(?<![.!?]\s)(?<![A-Z][a-z]+\s)\b([A-Z][a-z]{2,}\s[A-Z][a-z]{2,}(?:\s[A-Z][a-z]{2,})?)\b/g,
    confidence: "low",
  },
];

function maskValue(_value: string, type: string): string {
  const key = type.toUpperCase().replace(/\s+/g, "_");
  return `[${key}_REDACTED]`;
}

export function detectPII(text: string): ScanResult {
  const allMatches: {
    start: number;
    end: number;
    entity: Omit<PIIEntity, "start" | "end">;
  }[] = [];

  for (const def of PATTERNS) {
    const regex = new RegExp(def.pattern.source, def.pattern.flags);
    let match = regex.exec(text);
    while (match !== null) {
      const value = match[0];
      allMatches.push({
        start: match.index,
        end: match.index + value.length,
        entity: {
          type: def.type,
          category: def.category,
          value,
          maskedValue: maskValue(value, def.type),
          confidence: def.confidence,
        },
      });
      match = regex.exec(text);
    }
  }

  // Sort by start position
  allMatches.sort((a, b) => a.start - b.start);

  // Remove overlapping matches (keep first/higher priority)
  const entities: PIIEntity[] = [];
  let lastEnd = 0;

  for (const m of allMatches) {
    if (m.start >= lastEnd) {
      entities.push({ ...m.entity, start: m.start, end: m.end });
      lastEnd = m.end;
    }
  }

  // Build masked text
  let maskedText = "";
  let cursor = 0;
  for (const entity of entities) {
    maskedText += text.slice(cursor, entity.start);
    maskedText += entity.maskedValue;
    cursor = entity.end;
  }
  maskedText += text.slice(cursor);

  // Stats
  const stats: { [type: string]: number } = {};
  for (const e of entities) {
    stats[e.type] = (stats[e.type] || 0) + 1;
  }

  return {
    id: crypto.randomUUID(),
    timestamp: new Date(),
    originalText: text,
    entities,
    maskedText,
    stats,
  };
}

export function parseScanResultDates(results: ScanResult[]): ScanResult[] {
  return results.map((r) => ({
    ...r,
    timestamp: new Date(r.timestamp),
  }));
}
