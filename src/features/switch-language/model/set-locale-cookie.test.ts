import { describe, expect, it } from "vitest";
import { localeCookieString } from "./set-locale-cookie";

describe("localeCookieString", () => {
  it("keeps the chosen language for a year on every path", () => {
    expect(localeCookieString("uz")).toBe("NEXT_LOCALE=uz; path=/; max-age=31536000; samesite=lax");
  });
});
