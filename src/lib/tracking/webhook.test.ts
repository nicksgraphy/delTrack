import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { describe, it } from "node:test";
import {
  extractAfterShipWebhookTracking,
  verifyAfterShipWebhookSignature,
} from "@/lib/tracking/webhook";

describe("AfterShip webhook utilities", () => {
  it("verifies valid Base64 HMAC-SHA256 webhook signatures and rejects forged ones", () => {
    const secret = "whsec_test_secret_123";
    const rawBody = JSON.stringify({ event: "tracking_update", msg: { tracking_number: "1Z123" } });
    const validSig = createHmac("sha256", secret).update(rawBody, "utf8").digest("base64");

    assert.equal(verifyAfterShipWebhookSignature(rawBody, validSig, secret), true);
    assert.equal(verifyAfterShipWebhookSignature(rawBody, "forged==", secret), false);
    assert.equal(verifyAfterShipWebhookSignature(rawBody, null, secret), false);
    assert.equal(verifyAfterShipWebhookSignature(`${rawBody} `, validSig, secret), false);
  });

  it("extracts tracking payloads from AfterShip webhook body shapes", () => {
    const extracted = extractAfterShipWebhookTracking({
      event: "tracking_update",
      msg: {
        id: "1ecc6a55bdea4197a24b176a86fb677c",
        tracking_number: "1Z 87717EYN22217758",
        tag: "InTransit",
        checkpoints: [],
      },
    });

    assert.ok(extracted);
    assert.equal(extracted.event, "tracking_update");
    assert.equal(extracted.providerTrackingId, "1ecc6a55bdea4197a24b176a86fb677c");
    assert.equal(extracted.trackingNumber, "1Z87717EYN22217758");

    assert.equal(extractAfterShipWebhookTracking({ event: "ping" }), null);
  });
});
