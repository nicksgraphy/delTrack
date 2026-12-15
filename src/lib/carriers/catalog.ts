import type { CarrierCode, CarrierDefinition } from "@/types/shipment";

export const CARRIERS: readonly CarrierDefinition[] = [
  {
    code: "ups",
    name: "UPS",
    shortName: "UPS",
    trackingUrlTemplate: "https://www.ups.com/track?tracknum={trackingNumber}",
    supportsAutoDetect: true,
    formatHint: "Starts with 1Z (18 characters)",
    exampleTrackingNumber: "1Z999AA10123456784",
  },
  {
    code: "usps",
    name: "USPS",
    shortName: "USPS",
    trackingUrlTemplate: "https://tools.usps.com/go/TrackConfirmAction?tLabels={trackingNumber}",
    supportsAutoDetect: true,
    formatHint: "20–22 digits starting with 92/93/94/95, or S10 ending in US",
    exampleTrackingNumber: "9400111899223100012348",
  },
  {
    code: "fedex",
    name: "FedEx",
    shortName: "FedEx",
    trackingUrlTemplate: "https://www.fedex.com/fedextrack/?trknbr={trackingNumber}",
    supportsAutoDetect: true,
    formatHint: "12, 15, 20, or 22 digits, or door tag DT...",
    exampleTrackingNumber: "123456789012",
  },
  {
    code: "dhl",
    name: "DHL Express",
    shortName: "DHL",
    trackingUrlTemplate: "https://www.dhl.com/en/express/tracking.html?AWB={trackingNumber}",
    supportsAutoDetect: true,
    formatHint: "10 digits or JD/JJD prefix",
    exampleTrackingNumber: "1234567891",
  },
  {
    code: "amazon",
    name: "Amazon Logistics",
    shortName: "Amazon",
    trackingUrlTemplate: "https://track.amazon.com/tracking/{trackingNumber}",
    supportsAutoDetect: true,
    formatHint: "Starts with TBA followed by 12 digits",
    exampleTrackingNumber: "TBA312456789012",
  },
  {
    code: "ontrac",
    name: "OnTrac",
    shortName: "OnTrac",
    trackingUrlTemplate: "https://www.ontrac.com/tracking/?number={trackingNumber}",
    supportsAutoDetect: true,
    formatHint: "Starts with C or D followed by 14 digits",
    exampleTrackingNumber: "C10999911320231",
  },
  {
    code: "lasership",
    name: "LaserShip",
    shortName: "LaserShip",
    trackingUrlTemplate: "https://www.ontrac.com/tracking/?number={trackingNumber}",
    supportsAutoDetect: true,
    formatHint: "Starts with 1LS, LX, or LS",
    exampleTrackingNumber: "1LS724600123456",
  },
  {
    code: "canada_post",
    name: "Canada Post",
    shortName: "Canada Post",
    trackingUrlTemplate:
      "https://www.canadapost-postescanada.ca/track-reperage/en#/search?searchFor={trackingNumber}",
    supportsAutoDetect: true,
    formatHint: "16 digits or S10 ending in CA",
    exampleTrackingNumber: "EE123456785CA",
  },
  {
    code: "royal_mail",
    name: "Royal Mail",
    shortName: "Royal Mail",
    trackingUrlTemplate:
      "https://www.royalmail.com/track-your-item#/tracking-results/{trackingNumber}",
    supportsAutoDetect: true,
    formatHint: "13-character S10 code ending in GB",
    exampleTrackingNumber: "AB123456785GB",
  },
  {
    code: "other",
    name: "Other Carrier",
    shortName: "Other",
    trackingUrlTemplate: null,
    supportsAutoDetect: false,
    formatHint: "Any custom tracking number",
    exampleTrackingNumber: "CUSTOM123456",
  },
];

export const CARRIER_BY_CODE: Record<CarrierCode, CarrierDefinition> = CARRIERS.reduce(
  (acc, carrier) => {
    acc[carrier.code] = carrier;
    return acc;
  },
  {} as Record<CarrierCode, CarrierDefinition>
);

export function getCarrierByCode(code: CarrierCode): CarrierDefinition {
  return CARRIER_BY_CODE[code] ?? CARRIER_BY_CODE.other;
}

export function isKnownCarrierCode(value: string): value is CarrierCode {
  return Object.prototype.hasOwnProperty.call(CARRIER_BY_CODE, value);
}

export function getCarrierTrackingUrl(
  carrierCode: CarrierCode,
  trackingNumber: string
): string | null {
  const carrier = getCarrierByCode(carrierCode);
  if (!carrier.trackingUrlTemplate) {
    return null;
  }
  return carrier.trackingUrlTemplate.replace(
    "{trackingNumber}",
    encodeURIComponent(trackingNumber.trim())
  );
}
