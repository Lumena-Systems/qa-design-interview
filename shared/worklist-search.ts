/** Strip punctuation so "Hill, Gloria" and "hill gloria" share the same searchable text. */
export function normalizeWorklistSearchText(text: string): string {
  return text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** "Hill, Gloria" → also index as "Gloria Hill" for first-last search order. */
export function patientNameSearchVariants(patientName: string): string {
  const commaIdx = patientName.indexOf(',');
  if (commaIdx === -1) return patientName;

  const last = patientName.slice(0, commaIdx).trim();
  const first = patientName.slice(commaIdx + 1).trim();
  if (!last || !first) return patientName;

  return `${patientName} ${first} ${last}`;
}

/**
 * True when every whitespace-separated token in `query` appears in `haystack`
 * (case-insensitive, punctuation-insensitive). Lets "hill gloria" match
 * "Hill, Gloria" whether the user types first-last or last-first.
 */
export function matchesWorklistSearch(haystack: string, query: string): boolean {
  const normalizedQuery = normalizeWorklistSearchText(query);
  if (!normalizedQuery) return true;

  const hay = normalizeWorklistSearchText(haystack);
  const tokens = normalizedQuery.split(' ').filter(Boolean);
  return tokens.every((token) => hay.includes(token));
}

export function buildWorklistSearchHaystack(parts: {
  patientName?: string;
  mrn?: string;
  clinicianName?: string;
  taskLabel?: string;
  /** Codes, descriptions, IDs, and other row-specific searchable text. */
  extra?: Array<string | undefined | null>;
}): string {
  const segments: string[] = [];
  if (parts.patientName) {
    segments.push(patientNameSearchVariants(parts.patientName));
  }
  if (parts.mrn) segments.push(parts.mrn);
  if (parts.clinicianName) segments.push(parts.clinicianName);
  if (parts.taskLabel) segments.push(parts.taskLabel);
  if (parts.extra) {
    for (const field of parts.extra) {
      if (field) segments.push(field);
    }
  }
  return segments.join(' ');
}
