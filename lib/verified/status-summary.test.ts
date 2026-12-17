import { describe, expect, it } from "vitest";
import {
  classifyAuto,
  classifyManual,
  matchesCatalogFilter,
  rankToolGroup,
} from "./status-summary";

describe("status-summary", () => {
  it("classifies automatic statuses cleanly", () => {
    expect(classifyAuto({ level: "content", verdict: "runs" })).toEqual({
      kind: "pass",
      gatesPassed: 5,
    });
    expect(
      classifyAuto({ level: "content", verdict: "runs", errors_reported: true }),
    ).toEqual({
      kind: "pass_errors",
      gatesPassed: 5,
    });
    expect(classifyAuto({ level: "available", verdict: "fails" })).toEqual({
      kind: "fail",
      gatesPassed: 1,
    });
    expect(classifyAuto({ level: "available", verdict: "undetermined" })).toEqual({
      kind: "undetermined",
      gatesPassed: 1,
    });
    expect(classifyAuto({ level: "available", verdict: "out_of_scope" })).toEqual({
      kind: "out_of_scope",
      gatesPassed: 1,
    });
    expect(
      classifyAuto({ level: "available", verdict: "undetermined", out_of_scope: true }),
    ).toEqual({
      kind: "out_of_scope",
      gatesPassed: 1,
    });
    expect(
      classifyAuto({ level: "installs", verdict: "undetermined", cli_mapping_paused: true }),
    ).toEqual({
      kind: "cli_paused",
      gatesPassed: 2,
    });
    expect(
      classifyAuto({
        level: "available",
        verdict: "undetermined",
        assisted_attempted: true,
        assisted_level: "installs",
      }),
    ).toEqual({
      kind: "fail",
      gatesPassed: 2,
    });
    expect(
      classifyAuto({
        level: "available",
        verdict: "undetermined",
        assisted_attempted: true,
        assisted_level: "available",
      }),
    ).toEqual({
      kind: "fail",
      gatesPassed: 1,
    });
    expect(classifyAuto({ level: "content", instrument: "curated" })).toEqual({
      kind: "none",
      gatesPassed: 0,
    });
    expect(classifyAuto(null)).toEqual({ kind: "none", gatesPassed: 0 });
  });

  it("classifies manual statuses cleanly", () => {
    expect(classifyManual(null)).toBeNull();
    expect(
      classifyManual({ level: "content", verdict: "runs", instrument: "curated" }),
    ).toEqual({
      kind: "pass",
      gatesPassed: 5,
    });
    expect(
      classifyManual({
        level: "io",
        verdict: "runs",
        errors_reported: true,
        instrument: "curated",
      }),
    ).toEqual({
      kind: "pass_errors",
      gatesPassed: 4,
    });
    expect(
      classifyManual({ level: "installs", verdict: "fails", instrument: "curated" }),
    ).toEqual({
      kind: "fail",
      gatesPassed: 2,
    });
  });

  it("ranks automatic pass > manual verified pass > automatic fail > manual fail > undetermined", () => {
    const autoPass = rankToolGroup({ level: "content", verdict: "runs" }, null);
    const manualPass = rankToolGroup(
      { level: "available", verdict: "undetermined" },
      { level: "content", verdict: "runs", instrument: "curated" },
    );
    const autoFail = rankToolGroup({ level: "available", verdict: "fails" }, null);
    const manualFail = rankToolGroup(
      { level: "available", verdict: "undetermined" },
      { level: "installs", verdict: "fails", instrument: "curated" },
    );
    const undetermined = rankToolGroup(
      { level: "available", verdict: "undetermined" },
      null,
    );

    expect(autoPass).toBeGreaterThan(manualPass);
    expect(manualPass).toBeGreaterThan(autoFail);
    expect(autoFail).toBeGreaterThan(manualFail);
    expect(manualFail).toBeGreaterThan(undetermined);
  });

  it("partitions every tool into one mutually-exclusive outcome filter category", () => {
    const autoPass = { level: "content" as const, verdict: "runs" };
    const autoAdjusted = {
      level: "installs" as const,
      verdict: "undetermined",
      assisted_runs: true,
      assisted_level: "content" as const,
    };
    const autoFail = { level: "available" as const, verdict: "fails" };
    const autoUndet = { level: "available" as const, verdict: "undetermined" };
    const autoScope = {
      level: "available" as const,
      verdict: "undetermined",
      out_of_scope: true,
    };
    const manualPass = {
      level: "content" as const,
      verdict: "runs",
      instrument: "curated" as const,
    };
    const manualFail = {
      level: "installs" as const,
      verdict: "fails",
      instrument: "curated" as const,
    };

    const categories = [
      "auto",
      "assisted",
      "manual_pass",
      "fail",
      "undetermined",
      "out_of_scope",
    ] as const;

    const cases = [
      { auto: autoPass, manual: null, expected: "auto" },
      { auto: autoAdjusted, manual: null, expected: "assisted" },
      { auto: autoUndet, manual: manualPass, expected: "manual_pass" },
      // Automated setup failure rescued by Stage 3 manual pass belongs ONLY to manual_pass (never fail)
      { auto: autoFail, manual: manualPass, expected: "manual_pass" },
      { auto: autoUndet, manual: manualFail, expected: "fail" },
      { auto: autoFail, manual: null, expected: "fail" },
      { auto: autoUndet, manual: null, expected: "undetermined" },
      { auto: autoScope, manual: null, expected: "out_of_scope" },
    ] as const;

    for (const c of cases) {
      expect(matchesCatalogFilter("all", c.auto, c.manual)).toBe(true);
      const matched = categories.filter((cat) =>
        matchesCatalogFilter(cat, c.auto, c.manual),
      );
      expect(matched).toEqual([c.expected]);
    }
  });
});
