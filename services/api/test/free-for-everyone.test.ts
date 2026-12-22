import { env } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import { limits, type PlanName } from "shared";

import { limitsFor, resolvePlan, vaultLimitsFor } from "../src/lib/plan.ts";
import { applyMigrations, freshId, postJson, send } from "./helpers.ts";

/**
 * Hopshot is free and open source (Dec 2026): every install gets the full plan, with no
 * licence. What still bounds the hosted service is the per-network and per-vault caps in
 * config/limits.json.
 *
 * CLAUDE.md rule 8: happy path + limit + auth + expired.
 */

const HOP1 = new Uint8Array([0x48, 0x4f, 0x50, 0x31, 1, 2, 3]);

/** A send from an install that never bought anything: no `X-Hopshot-License`. */
function unlicensedSend(
  id: string,
  { ttl = "24h", install = "install-free", ip = "203.0.113.40" } = {},
): Promise<Response> {
  return send(`/v1/drops/${id}?ttl=${ttl}`, {
    method: "POST",
    headers: {
      "X-Hopshot-Install": install,
      "Content-Type": "application/octet-stream",
      "Content-Length": String(HOP1.byteLength),
      "CF-Connecting-IP": ip,
    },
    body: HOP1,
  });
}

beforeEach(async () => {
  await applyMigrations();
});

describe("plan resolution", () => {
  it("gives an install with no licence the full plan", async () => {
    const request = new Request("https://api.hopshot.xyz/v1/drops/x", {
      headers: { "X-Hopshot-Install": "install-free" },
    });
    const plan = await resolvePlan(request, env);
    expect(plan).toBe("sync");
    expect(limitsFor(plan).dropsPerDay).toBe(limits.sync.dropsPerDay);
    expect(vaultLimitsFor(plan).vault).toBe(true);
    expect(vaultLimitsFor(plan).maxPhones).toBe(limits.sync.maxPhones);
  });

  it("still denies a plan name the code does not know (deny by default)", () => {
    const unknown = "platinum" as PlanName;
    expect(limitsFor(unknown).dropsPerDay).toBe(0);
    expect(vaultLimitsFor(unknown).vault).toBe(false);
  });
});

describe("POST /v1/drops/:id without a licence", () => {
  it("accepts every expiry the full plan offers", async () => {
    for (const ttl of limits.sync.dropTtlOptions) {
      const response = await unlicensedSend(freshId(), { ttl });
      expect(response.status).toBe(201);
    }
  });

  it("still caps sends per network, so new install ids can't run up the service", async () => {
    for (let i = 0; i < limits.server.perIpDropsPerDay; i++) {
      const response = await unlicensedSend(freshId(), { install: `install-${i}` });
      expect(response.status).toBe(201);
    }
    const over = await unlicensedSend(freshId(), { install: "install-one-more" });
    expect(over.status).toBe(429);
  });
});

describe("POST /v1/vaults without a licence", () => {
  it("creates a vault, so anyone can pair a phone", async () => {
    const response = await postJson("/v1/vaults", { deviceName: "PC", kind: "desktop" });
    expect(response.status).toBe(201);
  });
});

describe("POST /v1/license/buy/:plan", () => {
  it("is gone: there is nothing to buy", async () => {
    const response = await send("/v1/license/buy/bundle", {
      method: "POST",
      headers: { "X-Hopshot-Install": "install-free", "Content-Type": "application/json" },
      body: "{}",
    });
    expect(response.status).toBe(410);
    expect((await response.json<{ error: { code: string } }>()).error.code).toBe("gone");
  });
});
