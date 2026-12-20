import assert from "node:assert/strict";
import test from "node:test";
import { createApi, type Env } from "../src/worker/api";

const mockEnv = {
  SITE_STAGE: "local",
  WINDSEED_ACCOUNT_ORIGIN: "https://windseed.app",
  DB: {
    prepare() {
      return {
        bind() { return this; },
        async all() { return { results: [] }; },
        async run() { return { success: true }; },
      };
    },
  },
} as unknown as Env;

test("rejects cross-site POST and allows empty sign-out POST", async () => {
  const api = createApi();
  const xsite = await api.request("https://listdunlin.windseed.app/api/metrics", {
    method: "POST",
    headers: { origin: "https://evil.example", "content-type": "application/json" },
    body: JSON.stringify({}),
  }, mockEnv);
  assert.equal(xsite.status, 403);

  const logout = await api.request("https://listdunlin.windseed.app/api/account/logout", {
    method: "POST",
  }, mockEnv);
  assert.equal(logout.status, 200);
});

test("gates guest checkout and full workbook download with 401", async () => {
  const api = createApi();
  const ck = await api.request("https://listdunlin.windseed.app/api/account/checkout", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ planSlug: "pro" }),
  }, mockEnv);
  assert.equal(ck.status, 401);

  const wb = await api.request("https://listdunlin.windseed.app/api/export/workbook", {}, mockEnv);
  assert.equal(wb.status, 401);

  const sample = await api.request("https://listdunlin.windseed.app/api/export/sample", {}, mockEnv);
  assert.equal(sample.status, 200);
});
