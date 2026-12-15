import type { Shipment } from "@/types/shipment";

function parseDate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return null;
  return new Date(ts);
}

function isSameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function formatEtaShort(iso: string | null | undefined, now = new Date()): string {
  const date = parseDate(iso);
  if (!date) return "Pending";

  if (isSameLocalDay(date, now)) {
    return "Today";
  }

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (isSameLocalDay(date, tomorrow)) {
    return "Tomorrow";
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function formatEtaFull(iso: string | null | undefined): string {
  const date = parseDate(iso);
  if (!date) return "Pending estimate";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatCheckpointDate(iso: string | null | undefined): string {
  const date = parseDate(iso);
  if (!date) return "—";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function formatCheckpointTime(iso: string | null | undefined): string {
  const date = parseDate(iso);
  if (!date) return "—";

  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRelativeTime(iso: string | null | undefined, now = new Date()): string {
  const date = parseDate(iso);
  if (!date) return "—";

  const diffMs = now.getTime() - date.getTime();
  const absSec = Math.round(Math.abs(diffMs) / 1000);

  if (absSec < 60) return "just now";
  const absMin = Math.round(absSec / 60);
  if (absMin < 60) return `${absMin}m ago`;
  const absHr = Math.round(absMin / 60);
  if (absHr < 24) return `${absHr}h ago`;
  const absDays = Math.round(absHr / 24);
  if (absDays < 30) return `${absDays}d ago`;

  return formatEtaFull(iso);
}

const COUNTRY_CANONICAL_MAP: Record<string, string> = {
  us: "United States",
  usa: "United States",
  "u.s.": "United States",
  "u.s.a.": "United States",
  "united states": "United States",
  "united states of america": "United States",
  ca: "Canada",
  can: "Canada",
  canada: "Canada",
  uk: "United Kingdom",
  gb: "United Kingdom",
  gbr: "United Kingdom",
  "united kingdom": "United Kingdom",
  de: "Germany",
  deu: "Germany",
  germany: "Germany",
  cn: "China",
  chn: "China",
  china: "China",
  mx: "Mexico",
  mex: "Mexico",
  mexico: "Mexico",
  fr: "France",
  fra: "France",
  france: "France",
  jp: "Japan",
  jpn: "Japan",
  japan: "Japan",
  au: "Australia",
  aus: "Australia",
  australia: "Australia",
  in: "India",
  ind: "India",
  india: "India",
};

const REGION_ABBREVIATIONS = new Set([
  // US states & territories
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA",
  "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD",
  "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ",
  "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC",
  "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY",
  "DC", "PR", "VI", "GU",
  // Canadian provinces
  "AB", "BC", "MB", "NB", "NL", "NS", "NT", "NU", "ON", "PE", "QC", "SK", "YT",
  // Common 2-letter international codes kept when paired with a single city (e.g. "Dover, UK")
  "UK", "GB", "EU", "JP", "CN", "MX", "FR", "IT", "ES", "AU",
  "BE", "AT", "CZ", "HK", "SG", "KR", "NZ", "IE", "CH", "SE", "NO", "DK", "PL", "PT",
]);

const LOWERCASE_CONNECTORS = new Set(["of", "the", "and", "at", "in", "on", "to", "for", "de", "la", "del"]);

const PRESERVED_ACRONYMS: Record<string, string> = {
  ups: "UPS",
  usps: "USPS",
  fedex: "FedEx",
  dhl: "DHL",
  ontrac: "OnTrac",
  lasership: "LaserShip",
  us: "US",
  usa: "USA",
  uk: "UK",
  po: "PO",
  id: "ID",
  zip: "ZIP",
};

function isCountryToken(token: string): boolean {
  return Boolean(COUNTRY_CANONICAL_MAP[token.trim().toLowerCase()]);
}

function canonicalCountryName(token: string): string | null {
  return COUNTRY_CANONICAL_MAP[token.trim().toLowerCase()] ?? null;
}

/**
 * Returns true when a location string contains only country names/codes
 * (e.g. "United States", "USA", "USA, United States", "US, United States").
 */
export function isGenericCountryLocation(location: string | null | undefined): boolean {
  if (!location) return false;
  const parts = location
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return false;
  return parts.every((part) => isCountryToken(part));
}

function titleCaseLocationWord(word: string, index: number): string {
  if (!word) return word;

  // Handle hyphenated names like "WINSTON-SALEM"
  if (word.includes("-")) {
    return word
      .split("-")
      .map((part, idx) => titleCaseLocationWord(part, index + idx))
      .join("-");
  }

  // Handle apostrophes like "O'FALLON" or "COEUR D'ALENE"
  if (word.includes("'")) {
    return word
      .split("'")
      .map((part, idx) => {
        if (!part) return part;
        if (idx > 0 && part.length === 1) return part.toLowerCase();
        return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
      })
      .join("'");
  }

  const lower = word.toLowerCase();
  if (index > 0 && LOWERCASE_CONNECTORS.has(lower)) {
    return lower;
  }

  // Handle "Mc..." names like "MCALLEN" -> "McAllen"
  if (lower.startsWith("mc") && lower.length > 3 && word === word.toUpperCase()) {
    return `Mc${lower.charAt(2).toUpperCase()}${lower.slice(3)}`;
  }

  // Keep already-mixed-case words (e.g. "McKinney", "DeKalb") intact
  if (word !== word.toUpperCase() && word !== word.toLowerCase()) {
    return word;
  }

  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

function formatLocationSegment(segment: string, isTrailingRegion: boolean): string {
  const trimmed = segment.trim().replace(/\s+/g, " ");
  if (!trimmed) return "";

  const upper = trimmed.toUpperCase();
  if (isTrailingRegion && REGION_ABBREVIATIONS.has(upper)) {
    return upper;
  }

  return trimmed
    .split(" ")
    .map((word, idx) => titleCaseLocationWord(word, idx))
    .join(" ");
}

/**
 * Formats carrier locations into clean, formal Title Case and removes redundant
 * country/ZIP duplicates (e.g. "MARYLAND HEIGHTS, MO, US, United States" -> "Maryland Heights, MO",
 * "USA, United States" -> "United States").
 */
export function formatLocationName(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const rawParts = trimmed
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  if (rawParts.length === 0) return null;

  // If every segment is a country token (e.g. "USA, United States"), collapse to a single clean country name
  if (rawParts.every((part) => isCountryToken(part))) {
    return canonicalCountryName(rawParts[rawParts.length - 1]) ?? "United States";
  }

  const cleaned: string[] = [];
  for (const part of rawParts) {
    // Skip trailing pure numeric postal codes when city/state already exists
    if (/^\d{5}(-\d{4})?$/.test(part) && cleaned.length >= 2) {
      continue;
    }

    // Deduplicate adjacent identical or equivalent country tokens
    const canonical = canonicalCountryName(part);
    if (canonical) {
      const prev = cleaned[cleaned.length - 1];
      if (prev && canonicalCountryName(prev) === canonical) {
        continue;
      }
      cleaned.push(part);
      continue;
    }

    // Skip exact case-insensitive duplicate of previous part
    const prev = cleaned[cleaned.length - 1];
    if (prev && prev.toLowerCase() === part.toLowerCase()) {
      continue;
    }

    cleaned.push(part);
  }

  // Strip redundant trailing country tokens when we already have city + state/region
  while (cleaned.length >= 3 && isCountryToken(cleaned[cleaned.length - 1])) {
    cleaned.pop();
  }

  // Also strip trailing "United States" / "USA" when preceded by a 2-letter US state (e.g. "Earth City, MO, United States")
  if (
    cleaned.length === 2 &&
    isCountryToken(cleaned[1]) &&
    cleaned[1].length > 2
  ) {
    // e.g. "New York, United States" -> keep clean canonical country
    cleaned[1] = canonicalCountryName(cleaned[1]) ?? cleaned[1];
  }

  const formatted = cleaned.map((part, idx) => {
    const isLast = idx === cleaned.length - 1;
    const isRegionPos = idx > 0 && (isLast || REGION_ABBREVIATIONS.has(part.toUpperCase()));
    return formatLocationSegment(part, isRegionPos);
  });

  return formatted.join(", ");
}

/**
 * Formats ALL-CAPS carrier scan messages into clean, formal sentence case
 * while preserving carrier acronyms and leaving already mixed-case text untouched.
 */
export function formatCarrierMessage(raw: string | null | undefined): string {
  if (!raw) return "";
  const trimmed = raw.trim().replace(/\s+/g, " ");
  if (!trimmed) return "";

  const letters = trimmed.replace(/[^A-Za-z]/g, "");
  if (letters.length === 0) return trimmed;

  const isMostlyAllCaps = letters === letters.toUpperCase() && letters.length >= 3;
  if (!isMostlyAllCaps) {
    return trimmed;
  }

  const lower = trimmed.toLowerCase();
  const sentence = lower.charAt(0).toUpperCase() + lower.slice(1);

  return sentence.replace(/\b([a-z]+)\b/gi, (match, word: string, offset: number) => {
    const known = PRESERVED_ACRONYMS[word.toLowerCase()];
    if (known) return known;
    if (offset === 0) return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    return word.toLowerCase();
  });
}

/**
 * Returns the package's current city/hub location (preferring the latest
 * city-level checkpoint scan over generic country-only label/transfer scans).
 */
export function getCurrentPackageLocation(shipment: Shipment): string {
  for (const event of shipment.events) {
    const loc = formatLocationName(event.location);
    if (loc && !isGenericCountryLocation(loc)) {
      return loc;
    }
  }

  const origin = formatLocationName(shipment.originLocation);
  if (origin && !isGenericCountryLocation(origin)) {
    return origin;
  }

  const destination = formatLocationName(shipment.destinationLocation);
  if (destination && !isGenericCountryLocation(destination)) {
    return destination;
  }

  if (origin) return origin;
  return "Location pending";
}

/**
 * Returns the earliest city-level origin location when available, avoiding
 * generic country-only manifest placeholders like "USA, United States".
 */
export function getOriginPackageLocation(shipment: Shipment): string | null {
  const origin = formatLocationName(shipment.originLocation);
  if (origin && !isGenericCountryLocation(origin)) {
    return origin;
  }

  const chronological = [...shipment.events].sort(
    (a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt)
  );
  for (const event of chronological) {
    const loc = formatLocationName(event.location);
    if (loc && !isGenericCountryLocation(loc)) {
      return loc;
    }
  }

  return origin;
}

/**
 * Returns a clean destination city, avoiding ALL CAPS or country-only strings.
 */
export function getDestinationPackageLocation(shipment: Shipment): string | null {
  const dest = formatLocationName(shipment.destinationLocation);
  if (dest && !isGenericCountryLocation(dest)) {
    return dest;
  }

  if (shipment.status === "delivered") {
    const current = getCurrentPackageLocation(shipment);
    if (current !== "Location pending" && !isGenericCountryLocation(current)) {
      return current;
    }
  }

  return null;
}

/**
 * Formats a single checkpoint's location for the tracking timeline.
 */
export function formatCheckpointLocation(raw: string | null | undefined): string {
  const formatted = formatLocationName(raw);
  if (!formatted) return "Location not provided";
  if (isGenericCountryLocation(formatted)) {
    return `${formatted} (city not provided)`;
  }
  return formatted;
}

export function getShipmentRouteText(shipment: Shipment): string {
  const origin = getOriginPackageLocation(shipment);
  const destination = getDestinationPackageLocation(shipment);

  if (origin && destination) {
    return `${origin} → ${destination}`;
  }
  if (destination) {
    return `To ${destination}`;
  }
  if (origin) {
    return `From ${origin}`;
  }
  return formatCarrierMessage(shipment.statusDetail) || "Awaiting carrier scan";
}
