# AI Privacy / PII Detector

## Current State
New project. No existing code.

## Requested Changes (Diff)

### Add
- Full PII detection application with text input and file upload
- Regex-based detection engine covering: names, phone numbers, email addresses, Aadhaar numbers, PAN numbers, passport numbers, credit card numbers, bank account numbers, IP addresses, locations, passwords, API keys, secret tokens, SSNs, URLs
- Visual PII highlighting with color-coded categories in the UI
- Masking/redaction toggle to replace detected PII with placeholders
- File upload support for TXT, CSV, JSON files (parsed client-side)
- Scan history stored in Motoko backend
- Structured JSON result format per scan
- Dashboard showing scan stats and recent history

### Modify
- None

### Remove
- None

## Implementation Plan
1. Motoko backend: store scan records (id, timestamp, text snippet, entity count, masked flag), query history, clear history
2. Frontend PII engine: comprehensive regex patterns for each entity type, plus heuristic name detection
3. Frontend components: TextScanner (input + results), FileUploader, PIIHighlighter, MaskToggle, HistoryPanel, StatsBar
4. Color-coded entity categories: Personal (blue), Financial (red), Government ID (orange), Network (purple), Credentials (yellow), Location (green)
5. Results panel shows detected entities in a table with type, value, position, confidence
6. Masking replaces values with [TYPE_REDACTED] in output text
