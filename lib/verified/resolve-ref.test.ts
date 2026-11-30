import { beforeEach, describe, expect, it, vi } from "vitest";

const ghPublic = vi.fn();

vi.mock("./github", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./github")>();
  return { ...actual, ghPublic: (...args: unknown[]) => ghPublic(...args) };
});

import { resolveRef } from "./trial";

describe("resolveRef default-branch HEAD rule", () => {
  beforeEach(() => {
    ghPublic.mockReset();
  });

  it("always resolves the latest commit on default_branch when ref is omitted", async () => {
    ghPublic.mockImplementation(async (path: string) => {
      if (path === "/repos/unique379r/strspy") {
        return { default_branch: "main", fork: false };
      }
      if (path === "/repos/unique379r/strspy/commits/main") {
        return { sha: "83525191ce28ae5e70bac86320b594340b2fa8ab" };
      }
      throw new Error(`unexpected GitHub call: ${path}`);
    });

    const res = await resolveRef("unique379r/strspy", undefined);
    expect(res).toEqual({
      sha: "83525191ce28ae5e70bac86320b594340b2fa8ab",
      label: "main",
      how: "head",
    });
    expect(ghPublic).not.toHaveBeenCalledWith("/repos/unique379r/strspy/releases/latest");
  });

  it("resolves an explicit tag, branch, or commit when provided", async () => {
    ghPublic.mockImplementation(async (path: string) => {
      if (path === "/repos/unique379r/strspy") {
        return { default_branch: "main", fork: false };
      }
      if (path === "/repos/unique379r/strspy/commits/STRspy2.0") {
        return { sha: "dafdee7e7e5672c8dc732e8577dbe153f53a12f5" };
      }
      return null;
    });

    const res = await resolveRef("unique379r/strspy", "STRspy2.0");
    expect(res).toEqual({
      sha: "dafdee7e7e5672c8dc732e8577dbe153f53a12f5",
      label: "STRspy2.0",
      how: "given",
    });
  });
});
