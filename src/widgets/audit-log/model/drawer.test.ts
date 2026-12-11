import { describe, expect, it } from "vitest";
import { isWideChange, opensDrawer } from "./drawer";

describe("isWideChange", () => {
  it("keeps short values in one little column", () => {
    expect(isWideChange(null, "Kirim")).toBe(false);
    expect(isWideChange("5 000 000", "6 000 000 UZS")).toBe(false);
  });

  it("gives a long change the whole line", () => {
    expect(isWideChange("Toʻlov sanasi: 08.12.2026", "Toʻlov sanasi: 24.12.2026")).toBe(true);
    expect(isWideChange(null, "Mijoz kanban doskasini soʻradi, ustunlar sudrab koʻchiriladi")).toBe(true);
  });
});

describe("opensDrawer", () => {
  it("doesn't open a row with nothing more to show", () => {
    expect(opensDrawer({ count: 0, hasReason: false, hasWide: false })).toBe(false);
    expect(opensDrawer({ count: 1, hasReason: false, hasWide: false })).toBe(false);
  });

  it("opens a row with several fields, a reason or a long change", () => {
    expect(opensDrawer({ count: 2, hasReason: false, hasWide: false })).toBe(true);
    expect(opensDrawer({ count: 0, hasReason: true, hasWide: false })).toBe(true);
    expect(opensDrawer({ count: 1, hasReason: false, hasWide: true })).toBe(true);
  });
});
