import { describe, expect, it } from "vitest";
import uz from "../../../messages/uz.json";
import { loadMessages, mergeMessages } from "./load-messages";

function strings(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string") return [[path, value]];
  return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) =>
    strings(v, path ? `${path}.${k}` : k),
  );
}

describe("mergeMessages", () => {
  it("keeps base values the override leaves out", () => {
    expect(mergeMessages({ a: { b: "x", c: "y" } }, { a: { b: "z" } })).toEqual({
      a: { b: "z", c: "y" },
    });
  });

  it("does not change the base object", () => {
    const base = { a: { b: "x" } };
    mergeMessages(base, { a: { b: "z" } });
    expect(base).toEqual({ a: { b: "x" } });
  });
});

describe("loadMessages", () => {
  it("returns the Uzbek messages for uz", async () => {
    expect(await loadMessages("uz")).toEqual(uz);
  });
});

describe("messages/uz.json", () => {
  it("is an object", () => {
    expect(typeof uz).toBe("object");
  });

  // ICU treats ' { } as syntax: a stray one silently changes the shown text.
  it.each(strings(uz))("%s has no stray ICU syntax characters", (_key, value) => {
    expect(value).not.toMatch(/'/);
    const withoutArgs = value.replace(/\{[a-zA-Z]+(, ?(plural|select|number|date)[^{}]*(\{[^{}]*\}[^{}]*)*)?\}/g, "");
    expect(withoutArgs).not.toMatch(/[{}]/);
  });
});
