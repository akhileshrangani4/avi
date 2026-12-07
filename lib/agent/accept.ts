// Content negotiation for `Accept: text/markdown`, following
// https://acceptmarkdown.com/guides/accept-parsing: rank by q, then by the
// specificity of the matching range, then by header order. q=0 rejects.

export const HTML = 'text/html';
export const MARKDOWN = 'text/markdown';

// Order matters: when both types match the same range (`*/*`), the first wins,
// so browsers and header-less clients keep getting HTML.
const PRODUCES = [HTML, MARKDOWN] as const;

export type Produced = (typeof PRODUCES)[number];

type AcceptEntry = { type: string; q: number; specificity: number };

function parseAccept(header: string): AcceptEntry[] {
  return header
    .split(',')
    .map(raw => raw.trim())
    .filter(Boolean)
    .map(raw => {
      const parts = raw.split(';').map(s => s.trim());
      const type = parts[0].toLowerCase();
      let q = 1;
      for (const param of parts.slice(1)) {
        const [name, value] = param.split('=').map(s => s.trim());
        if (name?.toLowerCase() === 'q') {
          const parsed = Number(value);
          if (!Number.isNaN(parsed)) q = Math.max(0, Math.min(1, parsed));
        }
      }
      const specificity = type === '*/*' ? 0 : type.endsWith('/*') ? 1 : 2;
      return { type, q, specificity };
    });
}

function matches(entry: AcceptEntry, candidate: string): boolean {
  if (entry.type === '*/*') return true;
  if (entry.type.endsWith('/*')) {
    return candidate.startsWith(entry.type.slice(0, -1));
  }
  return entry.type === candidate;
}

/**
 * Returns the representation to serve, or null when the client rejected every
 * type we produce (a 406 case). A missing or empty header means HTML.
 */
export function preferredType(
  header: string | null | undefined
): Produced | null {
  if (!header) return HTML;
  const entries = parseAccept(header);
  if (entries.length === 0) return HTML;

  let best: Produced | null = null;
  let bestQ = -1;
  let bestSpecificity = -1;
  let bestPosition = Infinity;

  for (const candidate of PRODUCES) {
    // The most specific matching range decides this candidate's q
    // (RFC 9110 §12.5.1), so `text/html;q=0, */*` still rejects HTML.
    let matched: AcceptEntry | null = null;
    let matchedPosition = Infinity;
    entries.forEach((entry, idx) => {
      if (!matches(entry, candidate)) return;
      if (
        matched === null ||
        entry.specificity > matched.specificity ||
        (entry.specificity === matched.specificity && idx < matchedPosition)
      ) {
        matched = entry;
        matchedPosition = idx;
      }
    });
    if (matched === null) continue;
    const { q, specificity } = matched as AcceptEntry;
    if (q <= 0) continue;

    if (
      q > bestQ ||
      (q === bestQ && specificity > bestSpecificity) ||
      (q === bestQ &&
        specificity === bestSpecificity &&
        matchedPosition < bestPosition)
    ) {
      best = candidate;
      bestQ = q;
      bestSpecificity = specificity;
      bestPosition = matchedPosition;
    }
  }

  return best;
}

export function wantsMarkdown(header: string | null | undefined): boolean {
  return preferredType(header) === MARKDOWN;
}
