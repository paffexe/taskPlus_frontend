import { describe, expect, it } from "vitest";
import { rowClickToggles } from "./row-click";

/** A stand-in for the clicked element: `closest` finds a control when it was one. */
const target = (insideControl: boolean) => ({
  closest: (selector: string) => (insideControl && selector.includes("a") ? {} : null),
});

describe("rowClickToggles", () => {
  it("toggles on a click on plain text in the row", () => {
    expect(rowClickToggles(target(false), "")).toBe(true);
  });

  it("leaves a click on a link or button to that control", () => {
    expect(rowClickToggles(target(true), "")).toBe(false);
  });

  it("does not toggle while the user selects text to copy", () => {
    expect(rowClickToggles(target(false), "192.168.1.104")).toBe(false);
  });

  it("does not toggle for a target that is not an element", () => {
    expect(rowClickToggles(null, "")).toBe(false);
  });
});
