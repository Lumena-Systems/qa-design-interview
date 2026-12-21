import { digitsOf } from '@/utils/fieldValidators';

/**
 * Parse clinical date shorthands into ISO 8601 (YYYY-MM-DD).
 *
 * Supported formats (in evaluation order):
 *   Already ISO              "2025-01-31"  → "2025-01-31"
 *   YYYYMMDD                 "20250131"    → "2025-01-31"
 *   MMDDYYYY (8 digits)      "01312025"    → "2025-01-31"
 *   MM/DD/YYYY               "01/31/2025"  → "2025-01-31"
 *   MM/DD/YY                 "01/31/25"    → "2025-01-31"
 *   MMDDYY (6 digits)        "013125"      → "2025-01-31"
 *   MM/DD (current year)     "01/31"       → "2025-01-31"
 *   MMDD (4 digits, current) "0131"        → "2025-01-31"
 *   M/D/YYYY                 "1/31/2025"   → "2025-01-31"
 *   M/D/YY                   "1/31/25"     → "2025-01-31"
 *
 * Any slash form may instead use dashes, dots, or internal spaces as separators
 * ("01-31-2025", "01.31.2025", "01 31 2025") — they are normalized to slashes
 * before parsing.
 *
 * Returns the ISO string on success, or null if the input cannot be parsed
 * into a valid calendar date.
 */
export function parseSmartDate(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;

  let candidate = parseCandidate(s);
  if (!candidate) {
    // Tolerate loose separators: collapse runs of dashes, dots, or internal
    // whitespace to a single slash, then retry. The ISO and pure-digit forms
    // already matched above, so this only rescues input the strict pass
    // rejected — it never reinterprets a value already accepted.
    const normalized = s.replace(/[.\-\s]+/g, '/');
    if (normalized !== s) candidate = parseCandidate(normalized);
  }

  if (!candidate) return null;
  return isValidDate(candidate) ? candidate : null;
}

/** Run the ordered parser chain once against an already-trimmed string. */
function parseCandidate(s: string): string | null {
  return (
    tryIso(s) ??
    tryYyyyMmDd8(s) ??
    tryMmDdYyyy8(s) ??
    trySlashFull(s) ??
    trySlashShortYear(s) ??
    trySlashMd(s) ??
    tryMmDdYy6(s) ??
    tryMmDd4(s)
  );
}

/**
 * Progressive MM/DD/YYYY mask for live, keystroke-by-keystroke typing: derive
 * the slashes from the digit run so the user never types one (`01032025` becomes
 * `01/03/2025` as they type). It re-derives from digits every call, so an already
 * auto-inserted slash never blocks the next one.
 *
 * This intentionally assumes MM/DD/YYYY for *typed* input — the richer formats
 * (ISO, YYYYMMDD, single-digit M/D, dash/dot separators, pastes) are handled by
 * `parseSmartDate` on blur, which the caller still runs. Callers should skip this
 * for paste-sized changes so those forms aren't mangled before blur.
 */
export function formatDateLive(raw: string): string {
  const digits = digitsOf(raw).slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/**
 * Format an ISO date (YYYY-MM-DD) as MM/DD/YYYY for display.
 * Returns empty string for blank/null values.
 */
export function formatDisplayDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return iso;
  return `${m[2]}/${m[3]}/${m[1]}`;
}

/** Parse YYYY-MM-DD to a local Date, or undefined when invalid/blank. */
export function dateFromIso(iso: string): Date | undefined {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return undefined;
  const y = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const d = new Date(y, month - 1, day);
  if (d.getFullYear() !== y || d.getMonth() !== month - 1 || d.getDate() !== day) {
    return undefined;
  }
  return d;
}

/** Format a local Date as YYYY-MM-DD. */
export function isoFromDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// ---------------------------------------------------------------------------
// Parsers
// ---------------------------------------------------------------------------

function tryIso(s: string): string | null {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}

function tryYyyyMmDd8(s: string): string | null {
  if (!/^\d{8}$/.test(s)) return null;
  const year = s.slice(0, 4);
  const month = s.slice(4, 6);
  const day = s.slice(6, 8);
  // Distinguish YYYYMMDD from MMDDYYYY: year in 1900-2099 range
  if (Number(year) >= 1900 && Number(year) <= 2099) {
    return `${year}-${month}-${day}`;
  }
  return null;
}

function tryMmDdYyyy8(s: string): string | null {
  if (!/^\d{8}$/.test(s)) return null;
  const month = s.slice(0, 2);
  const day = s.slice(2, 4);
  const year = s.slice(4, 8);
  if (Number(year) >= 1900 && Number(year) <= 2099) {
    return `${year}-${month}-${day}`;
  }
  return null;
}

function trySlashFull(s: string): string | null {
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  return `${m[3]}-${pad(m[1])}-${pad(m[2])}`;
}

function trySlashShortYear(s: string): string | null {
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2})$/);
  if (!m) return null;
  const year = expandTwoDigitYear(Number(m[3]));
  return `${year}-${pad(m[1])}-${pad(m[2])}`;
}

function trySlashMd(s: string): string | null {
  const m = s.match(/^(\d{1,2})\/(\d{1,2})$/);
  if (!m) return null;
  const year = new Date().getFullYear();
  return `${year}-${pad(m[1])}-${pad(m[2])}`;
}

function tryMmDdYy6(s: string): string | null {
  if (!/^\d{6}$/.test(s)) return null;
  const month = s.slice(0, 2);
  const day = s.slice(2, 4);
  const year = expandTwoDigitYear(Number(s.slice(4, 6)));
  return `${year}-${month}-${day}`;
}

function tryMmDd4(s: string): string | null {
  if (!/^\d{4}$/.test(s)) return null;
  const month = s.slice(0, 2);
  const day = s.slice(2, 4);
  const year = new Date().getFullYear();
  return `${year}-${month}-${day}`;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function pad(n: string | number): string {
  return String(n).padStart(2, '0');
}

function expandTwoDigitYear(yy: number): number {
  // Pivot: 00-49 → 2000s, 50-99 → 1900s (standard MS/Windows pivot)
  return yy <= 49 ? 2000 + yy : 1900 + yy;
}

function isValidDate(iso: string): boolean {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return false;
  // Guard against JS date overflow/wrap (e.g. Feb 30 becoming Mar 2)
  const [year, month, day] = iso.split('-').map(Number);
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() + 1 === month &&
    d.getUTCDate() === day
  );
}
