import assert from "node:assert/strict";
import test from "node:test";
import { items, pricedItems, estimateEspCost } from "../src/lib/catalog";

test("catalog has live ESPs and verified pricing models", () => {
  assert.ok(items.length >= 125, `expected >=125 items, got ${items.length}`);
  assert.ok(pricedItems.length >= 20, `expected >=20 priced items, got ${pricedItems.length}`);
});

test("Flodesk stays flat regardless of subscriber count", () => {
  const flodesk = items.find((i) => i.slug === "flodesk");
  assert.ok(flodesk);
  const a1 = estimateEspCost(flodesk, 1000, 4, "annual")!;
  const a2 = estimateEspCost(flodesk, 100000, 20, "annual")!;
  const m1 = estimateEspCost(flodesk, 10000, 4, "monthly")!;
  assert.equal(a1.annualTotalUsd, 456);
  assert.equal(a2.annualTotalUsd, 456);
  assert.equal(m1.annualTotalUsd, 552);
});

test("Bento exact formula scales cleanly across brackets", () => {
  const bento = items.find((i) => i.slug === "bento");
  assert.ok(bento);
  assert.equal(estimateEspCost(bento, 5000, 4, "monthly")!.monthlyUsd, 29);
  assert.equal(estimateEspCost(bento, 10000, 4, "monthly")!.monthlyUsd, 79);
  assert.equal(estimateEspCost(bento, 60000, 4, "monthly")!.monthlyUsd, 569);
});

test("Mailcoach scales by emails sent, not subscriber count", () => {
  const mc = items.find((i) => i.slug === "mailcoach");
  assert.ok(mc);
  const lowSend = estimateEspCost(mc, 25000, 1, "monthly")!;
  const highSend = estimateEspCost(mc, 25000, 8, "monthly")!;
  assert.ok(highSend.annualTotalUsd > lowSend.annualTotalUsd);
  assert.equal(estimateEspCost(mc, 1000, 2, "monthly")!.monthlyUsd, 9.99);
});

test("Open-source self-hosted tools cost $0 license", () => {
  const lm = items.find((i) => i.slug === "listmonk");
  assert.ok(lm);
  assert.equal(estimateEspCost(lm, 50000, 8, "annual")!.annualTotalUsd, 0);
});
