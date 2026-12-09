import { describe, expect, it, vi } from "vitest";
import { rateLimit } from "./rate-limit";

describe("rate limiter eviction", () => {
  it("does not let a short-window caller clear a long-window lockout", () => {
    const hour = 60 * 60 * 1000;
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
      expect(rateLimit("evict:login", 1, hour).ok).toBe(true);
      expect(rateLimit("evict:login", 1, hour).ok).toBe(false);
      // Two minutes later, a flood of one-minute keys pushes the map past its bound.
      vi.setSystemTime(new Date("2026-01-01T00:02:00Z"));
      for (let i = 0; i < 10_050; i++) rateLimit(`evict:flood:${i}`, 100, 60 * 1000);
      expect(rateLimit("evict:login", 1, hour).ok).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});
