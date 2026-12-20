import assert from "node:assert/strict";
import test from "node:test";
import { unzipSync, strFromU8 } from "fflate";
import { buildEspWorkbook } from "../src/lib/workbook";

test("sample and full workbooks contain 5 sheets with live Excel formulas", () => {
  const sample = unzipSync(buildEspWorkbook({ sampleOnly: true, subscribers: 10000, sendsPerMonth: 4, billingCycle: "annual" }));
  const full = unzipSync(buildEspWorkbook({ sampleOnly: false, subscribers: 25000, sendsPerMonth: 8, billingCycle: "monthly" }));

  for (const files of [sample, full]) {
    assert.ok(files["xl/worksheets/sheet1.xml"]);
    assert.ok(files["xl/worksheets/sheet5.xml"]);
    const wb = strFromU8(files["xl/workbook.xml"]);
    assert.ok(wb.includes("Inputs"));
    assert.ok(wb.includes("ESP Rate Comparison"));
    assert.ok(wb.includes("Deliverability &amp; RFP Scorecard"));
    const s2 = strFromU8(files["xl/worksheets/sheet2.xml"]);
    assert.ok(s2.includes("<f>"), "expected live formulas in rate sheet");
    const s5 = strFromU8(files["xl/worksheets/sheet5.xml"]);
    assert.ok(s5.includes("SUMPRODUCT"), "expected RFP weighted score formula");
  }
});
