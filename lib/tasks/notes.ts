export type TaskNoteLink = {
  label: string;
  url: string;
};

export type TaskNotes = {
  points: string[];
  links: TaskNoteLink[];
};

export function sanitizeNoteUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const withScheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function normalizeTaskNotes(raw: unknown): TaskNotes | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const candidate = raw as {
    points?: unknown;
    links?: unknown;
  };

  const points = Array.isArray(candidate.points)
    ? candidate.points
        .map((item) => (typeof item === "string" ? item.trim() : ""))
        .filter(Boolean)
    : [];

  const links: TaskNoteLink[] = [];
  if (Array.isArray(candidate.links)) {
    for (const item of candidate.links) {
      if (!item || typeof item !== "object") continue;
      const entry = item as { label?: unknown; url?: unknown };
      const rawUrl = typeof entry.url === "string" ? entry.url : "";
      const safeUrl = sanitizeNoteUrl(rawUrl);
      if (!safeUrl) continue;
      const label =
        typeof entry.label === "string" ? entry.label.trim() : "";
      links.push({
        label: label || safeUrl,
        url: safeUrl,
      });
    }
  }

  if (points.length === 0 && links.length === 0) {
    return null;
  }

  return { points, links };
}
