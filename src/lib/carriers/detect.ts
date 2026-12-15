import { getCarrierByCode } from "@/lib/carriers/catalog";
import type {
  CarrierCode,
  CarrierDetectionCandidate,
  CarrierDetectionConfidence,
  CarrierDetectionResult,
} from "@/types/shipment";

const CONFIDENCE_RANK: Record<CarrierDetectionConfidence, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

/**
 * Normalizes a raw user-entered tracking string by stripping spaces, hyphens,
 * underscores, hash symbols, and invisible Unicode whitespace, then uppercasing.
 */
export function normalizeTrackingNumber(raw: string): string {
  return raw
    .replace(/[\s\-_#\u200B-\u200D\uFEFF]+/g, "")
    .trim()
    .toUpperCase();
}

/**
 * UPS 1Z check-digit verification (18 characters: "1Z" + 15 alnum + 1 check digit).
 */
export function isValidUps1ZCheckDigit(code: string): boolean {
  if (!/^1Z[A-Z0-9]{15}\d$/.test(code)) {
    return false;
  }

  let sum = 0;
  for (let i = 0; i < 15; i += 1) {
    const ch = code.charCodeAt(i + 2);
    const val = ch >= 48 && ch <= 57 ? ch - 48 : (ch - 63) % 10;
    sum += i % 2 === 0 ? val : val * 2;
  }

  const expected = (10 - (sum % 10)) % 10;
  return expected === Number(code[17]);
}

/**
 * FedEx 12-digit Express/Ground weighted check digit (weights 3, 1, 7 mod 11).
 */
export function isValidFedEx12CheckDigit(code: string): boolean {
  if (!/^\d{12}$/.test(code)) {
    return false;
  }

  const weights = [3, 1, 7];
  let sum = 0;
  for (let i = 0; i < 11; i += 1) {
    sum += Number(code[i]) * weights[i % 3];
  }

  const rem = sum % 11;
  const expected = rem === 10 ? 0 : rem;
  return expected === Number(code[11]);
}

/**
 * FedEx 15-digit Ground check digit (alternating 1, 3 from left -> right-to-left 3, 1 mod 10).
 */
export function isValidFedEx15CheckDigit(code: string): boolean {
  if (!/^\d{15}$/.test(code)) {
    return false;
  }

  let sum = 0;
  for (let i = 0; i < 14; i += 1) {
    const digit = Number(code[i]);
    sum += i % 2 === 0 ? digit : digit * 3;
  }

  const expected = (10 - (sum % 10)) % 10;
  return expected === Number(code[14]);
}

/**
 * Standard GS1/USPS IMpb Mod-10 check digit (right-to-left alternating weights 3, 1).
 */
export function isValidUspsMod10CheckDigit(code: string): boolean {
  if (!/^\d{20,34}$/.test(code)) {
    return false;
  }

  // Strip optional 420 + 5-digit routing ZIP prefix if present on IMpb barcodes.
  const payload = code.length >= 28 && code.startsWith("420") ? code.slice(8) : code;
  if (payload.length < 20) {
    return false;
  }

  let sum = 0;
  const bodyLen = payload.length - 1;
  for (let i = 0; i < bodyLen; i += 1) {
    const digit = Number(payload[bodyLen - 1 - i]);
    sum += i % 2 === 0 ? digit * 3 : digit;
  }

  const expected = (10 - (sum % 10)) % 10;
  return expected === Number(payload[payload.length - 1]);
}

/**
 * DHL Express 10-digit waybill check digit (first 9 digits mod 7 === 10th digit).
 */
export function isValidDhl10CheckDigit(code: string): boolean {
  if (!/^\d{10}$/.test(code)) {
    return false;
  }

  const prefix = Number(code.slice(0, 9));
  const check = Number(code[9]);
  return prefix % 7 === check;
}

/**
 * UPU S10 international postal check digit (2 letters + 8 digits + 1 check digit + 2 country letters).
 */
export function isValidS10CheckDigit(code: string): boolean {
  if (!/^[A-Z]{2}\d{9}[A-Z]{2}$/.test(code)) {
    return false;
  }

  const weights = [8, 6, 4, 2, 3, 5, 9, 7];
  let sum = 0;
  for (let i = 0; i < 8; i += 1) {
    sum += Number(code[i + 2]) * weights[i];
  }

  const rem = 11 - (sum % 11);
  const expected = rem === 10 ? 0 : rem === 11 ? 5 : rem;
  return expected === Number(code[10]);
}

function makeCandidate(
  carrierCode: CarrierCode,
  confidence: CarrierDetectionConfidence,
  reason: string
): CarrierDetectionCandidate {
  return {
    carrierCode,
    carrierName: getCarrierByCode(carrierCode).name,
    confidence,
    reason,
  };
}

/**
 * Detects the most likely carrier(s) from a raw tracking number using
 * prefix patterns, length rules, and carrier check-digit validation.
 */
export function detectCarrier(rawTrackingNumber: string): CarrierDetectionResult {
  const code = normalizeTrackingNumber(rawTrackingNumber);
  if (code.length < 6) {
    return {
      normalizedTrackingNumber: code,
      detected: null,
      candidates: [],
    };
  }

  const matches: CarrierDetectionCandidate[] = [];

  // 1. UPS
  if (/^1Z[A-Z0-9]{16}$/.test(code)) {
    if (isValidUps1ZCheckDigit(code)) {
      matches.push(makeCandidate("ups", "high", "UPS 1Z format and check digit verified"));
    } else {
      matches.push(makeCandidate("ups", "medium", "Matches UPS 18-character 1Z format"));
    }
  } else if (/^(T\d{10}|9\d{17})$/.test(code)) {
    matches.push(makeCandidate("ups", "medium", "Matches UPS Mail Innovations / reference format"));
  }

  // 2. Amazon Logistics
  if (/^TBA\d{12}$/.test(code)) {
    matches.push(makeCandidate("amazon", "high", "Matches Amazon Logistics TBA prefix format"));
  }

  // 3. LaserShip
  if (/^(1LS|LX|LS)\d{12,15}$/.test(code)) {
    matches.push(makeCandidate("lasership", "high", "Matches LaserShip prefix format"));
  }

  // 4. OnTrac
  if (/^[CD]\d{14}$/.test(code)) {
    matches.push(makeCandidate("ontrac", "high", "Matches OnTrac C/D 15-character format"));
  }

  // 5. UPU S10 International Postal (Royal Mail GB, Canada Post CA, USPS US)
  if (/^[A-Z]{2}\d{9}[A-Z]{2}$/.test(code)) {
    const country = code.slice(11);
    const validS10 = isValidS10CheckDigit(code);
    const confidence: CarrierDetectionConfidence = validS10 ? "high" : "medium";
    const suffixReason = validS10 ? "S10 format and check digit verified" : "Matches S10 postal format";

    if (country === "GB") {
      matches.push(makeCandidate("royal_mail", confidence, `Royal Mail ${suffixReason}`));
    } else if (country === "CA") {
      matches.push(makeCandidate("canada_post", confidence, `Canada Post ${suffixReason}`));
    } else if (country === "US") {
      matches.push(makeCandidate("usps", confidence, `USPS ${suffixReason}`));
    }
  }

  // 6. USPS numeric IMpb / legacy formats
  if (/^(420\d{5})?(9[2345]\d{18,24})$/.test(code)) {
    const validCheck = isValidUspsMod10CheckDigit(code);
    matches.push(
      makeCandidate(
        "usps",
        validCheck ? "high" : "medium",
        validCheck
          ? "USPS IMpb format and Mod-10 check digit verified"
          : "Matches USPS 20–26 digit IMpb format"
      )
    );
  } else if (/^(03|70|82)\d{18}$/.test(code)) {
    matches.push(makeCandidate("usps", "medium", "Matches USPS 20-digit tracking format"));
  }

  // 7. FedEx
  if (/^DT\d{12}$/.test(code)) {
    matches.push(makeCandidate("fedex", "high", "Matches FedEx door tag format"));
  } else if (/^\d{12}$/.test(code)) {
    if (isValidFedEx12CheckDigit(code)) {
      matches.push(makeCandidate("fedex", "high", "FedEx 12-digit format and check digit verified"));
    } else {
      matches.push(makeCandidate("fedex", "medium", "Matches FedEx 12-digit numeric format"));
    }
  } else if (/^\d{15}$/.test(code)) {
    if (isValidFedEx15CheckDigit(code)) {
      matches.push(makeCandidate("fedex", "high", "FedEx 15-digit format and check digit verified"));
    } else {
      matches.push(makeCandidate("fedex", "medium", "Matches FedEx 15-digit numeric format"));
    }
  } else if (/^(96\d{18}|96\d{20}|02\d{18})$/.test(code)) {
    matches.push(makeCandidate("fedex", "high", "Matches FedEx Ground / SmartPost 20–22 digit format"));
  }

  // 8. DHL Express / eCommerce
  if (/^(JD|JJD)\d{16,18}$/.test(code)) {
    matches.push(makeCandidate("dhl", "high", "Matches DHL JD/JJD piece ID format"));
  } else if (/^\d{10}$/.test(code)) {
    if (isValidDhl10CheckDigit(code)) {
      matches.push(makeCandidate("dhl", "high", "DHL 10-digit waybill and Mod-7 check digit verified"));
    } else {
      matches.push(makeCandidate("dhl", "medium", "Matches DHL 10-digit numeric waybill format"));
    }
  } else if (/^(GM|RX)\d{14,18}$/.test(code)) {
    matches.push(makeCandidate("dhl", "medium", "Matches DHL eCommerce format"));
  }

  // 9. Canada Post 16-digit domestic numeric
  if (/^\d{16}$/.test(code)) {
    matches.push(makeCandidate("canada_post", "medium", "Matches Canada Post 16-digit format"));
  }

  // Deduplicate by carrierCode keeping the highest confidence match
  const bestByCarrier = new Map<CarrierCode, CarrierDetectionCandidate>();
  for (const candidate of matches) {
    const existing = bestByCarrier.get(candidate.carrierCode);
    if (
      !existing ||
      CONFIDENCE_RANK[candidate.confidence] > CONFIDENCE_RANK[existing.confidence]
    ) {
      bestByCarrier.set(candidate.carrierCode, candidate);
    }
  }

  const candidates = Array.from(bestByCarrier.values()).sort(
    (a, b) => CONFIDENCE_RANK[b.confidence] - CONFIDENCE_RANK[a.confidence]
  );

  return {
    normalizedTrackingNumber: code,
    detected: candidates[0] ?? null,
    candidates,
  };
}
