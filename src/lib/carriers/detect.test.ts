import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CARRIERS, getCarrierTrackingUrl } from "@/lib/carriers/catalog";
import {
  detectCarrier,
  isValidDhl10CheckDigit,
  isValidFedEx12CheckDigit,
  isValidFedEx15CheckDigit,
  isValidS10CheckDigit,
  isValidUps1ZCheckDigit,
  isValidUspsMod10CheckDigit,
  normalizeTrackingNumber,
} from "@/lib/carriers/detect";

describe("normalizeTrackingNumber", () => {
  it("strips spaces, hyphens, hash symbols, and uppercases input", () => {
    assert.equal(normalizeTrackingNumber("  1z 999-aa1-0123-4567-84 "), "1Z999AA10123456784");
    assert.equal(normalizeTrackingNumber("#tba_3124-5678-9012"), "TBA312456789012");
  });
});

describe("check-digit validators", () => {
  it("validates UPS 1Z check digits", () => {
    assert.equal(isValidUps1ZCheckDigit("1Z999AA10123456784"), true);
    assert.equal(isValidUps1ZCheckDigit("1Z999AA10123456785"), false);
  });

  it("validates FedEx 12-digit and 15-digit check digits", () => {
    assert.equal(isValidFedEx12CheckDigit("123456789012"), true);
    assert.equal(isValidFedEx12CheckDigit("123456789019"), false);
    assert.equal(isValidFedEx15CheckDigit("449044304137821"), true);
    assert.equal(isValidFedEx15CheckDigit("449044304137822"), false);
  });

  it("validates USPS Mod-10 IMpb check digits (with and without 420 ZIP prefix)", () => {
    assert.equal(isValidUspsMod10CheckDigit("9400111899223100012348"), true);
    assert.equal(isValidUspsMod10CheckDigit("420787019400111899223100012348"), true);
    assert.equal(isValidUspsMod10CheckDigit("9400111899223100012340"), false);
  });

  it("validates DHL 10-digit Mod-7 check digits", () => {
    assert.equal(isValidDhl10CheckDigit("1234567891"), true);
    assert.equal(isValidDhl10CheckDigit("1234567893"), false);
  });

  it("validates UPU S10 international postal check digits", () => {
    assert.equal(isValidS10CheckDigit("AB123456785GB"), true);
    assert.equal(isValidS10CheckDigit("EE123456785CA"), true);
    assert.equal(isValidS10CheckDigit("AB123456789GB"), false);
  });
});

describe("detectCarrier", () => {
  it("auto-detects every supported carrier catalog example cleanly", () => {
    for (const carrier of CARRIERS) {
      if (!carrier.supportsAutoDetect) continue;
      const result = detectCarrier(carrier.exampleTrackingNumber);
      assert.equal(
        result.detected?.carrierCode,
        carrier.code,
        `Expected ${carrier.exampleTrackingNumber} to detect as ${carrier.code}`
      );
      assert.equal(
        result.detected?.confidence,
        "high",
        `Expected high confidence for ${carrier.code} example`
      );
    }
  });

  it("normalizes formatted tracking inputs before detection", () => {
    const result = detectCarrier("1z-999-aa1 0123 4567 84");
    assert.equal(result.normalizedTrackingNumber, "1Z999AA10123456784");
    assert.equal(result.detected?.carrierCode, "ups");
    assert.equal(result.detected?.confidence, "high");
  });

  it("downgrades confidence to medium when format matches but check digit fails", () => {
    const ups = detectCarrier("1Z999AA10123456785");
    assert.equal(ups.detected?.carrierCode, "ups");
    assert.equal(ups.detected?.confidence, "medium");

    const fedex = detectCarrier("794644790132");
    assert.equal(fedex.detected?.carrierCode, "fedex");
    assert.equal(fedex.detected?.confidence, "medium");
  });

  it("detects DHL JD piece IDs and FedEx door tags", () => {
    assert.equal(detectCarrier("JD014600006753429182").detected?.carrierCode, "dhl");
    assert.equal(detectCarrier("DT123456789012").detected?.carrierCode, "fedex");
  });

  it("returns null detection for short or unrecognized strings", () => {
    assert.equal(detectCarrier("123").detected, null);
    assert.equal(detectCarrier("CUSTOMTRACKING999").detected, null);
  });
});

describe("getCarrierTrackingUrl", () => {
  it("builds valid carrier tracking links and returns null for custom/other carrier", () => {
    assert.equal(
      getCarrierTrackingUrl("ups", "1Z999AA10123456784"),
      "https://www.ups.com/track?tracknum=1Z999AA10123456784"
    );
    assert.equal(getCarrierTrackingUrl("other", "CUSTOM123456"), null);
  });
});
