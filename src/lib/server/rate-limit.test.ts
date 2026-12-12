// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { hit, hitAll } from "./rate-limit";

let n = 0;
const key = () => `test-${++n}`;

describe("rate-limit", () => {
  afterEach(() => vi.useRealTimers());

  it("bloque au-delà du maximum et indique le délai", () => {
    vi.useFakeTimers();
    const k = key();
    const limit = { max: 2, windowMs: 60_000 };
    expect(hit(k, limit).ok).toBe(true);
    expect(hit(k, limit).ok).toBe(true);
    expect(hit(k, limit)).toEqual({ ok: false, retryAfter: 60 });
  });

  it("libère après la fenêtre glissante", () => {
    vi.useFakeTimers();
    const k = key();
    const limit = { max: 1, windowMs: 1_000 };
    expect(hit(k, limit).ok).toBe(true);
    expect(hit(k, limit).ok).toBe(false);
    vi.advanceTimersByTime(1_001);
    expect(hit(k, limit).ok).toBe(true);
  });

  it("hitAll s'arrête à la première limite dépassée", () => {
    const a = key();
    const b = key();
    expect(hitAll([[a, { max: 1, windowMs: 60_000 }]]).ok).toBe(true);
    const result = hitAll([
      [a, { max: 1, windowMs: 60_000 }],
      [b, { max: 1, windowMs: 60_000 }],
    ]);
    expect(result.ok).toBe(false);
    expect(hit(b, { max: 1, windowMs: 60_000 }).ok).toBe(true); // b non consommé
  });
});
