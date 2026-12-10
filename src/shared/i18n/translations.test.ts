import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import uz from "../../../messages/uz.json";
import { routing } from "./routing";

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") out.set(full, value);
    else for (const [k, v] of flatten(value, full)) out.set(k, v);
  }
  return out;
}

/** Names of the values a message takes: {name} and {name, plural, …}. Plural branches use #. */
function argNames(message: string): string[] {
  const names = new Set<string>();
  let depth = 0;
  for (let i = 0; i < message.length; i++) {
    if (message[i] === "{") {
      if (depth === 0) names.add(/^\{\s*([a-zA-Z]+)/.exec(message.slice(i))?.[1] ?? "?");
      depth++;
    } else if (message[i] === "}") depth--;
  }
  return [...names].sort();
}

/** Brand names, currencies and codes that stay in Latin letters in every language. */
const LATIN_ALLOWED =
  /\b(TaskPlus|Uzcard|Humo|Visa|Click|Payme|UZS|USD|ID|CRM|IT|HR|Telegram|URL|IP|PDF|Excel|SMS|API|v|Landing page|username|qwerty|abc)\b/g;

const base = flatten(uz as Tree);
const others = routing.locales.filter((locale) => locale !== routing.defaultLocale);

describe.each(others)("messages/%s.json", (locale) => {
  const file = path.resolve(__dirname, `../../../messages/${locale}.json`);
  const own = flatten(JSON.parse(fs.readFileSync(file, "utf8")) as Tree);

  it("translates every Uzbek message and adds no unknown keys", () => {
    expect([...base.keys()].filter((key) => !own.has(key))).toEqual([]);
    expect([...own.keys()].filter((key) => !base.has(key))).toEqual([]);
  });

  it("takes the same values as the Uzbek message", () => {
    const wrong = [...own].filter(([key, value]) => base.has(key) && argNames(value).join() !== argNames(base.get(key)!).join());
    expect(wrong).toEqual([]);
  });

  it("has no stray ICU syntax characters", () => {
    const bad = [...own].filter(([, value]) => {
      if (value.includes("'")) return true;
      let depth = 0;
      for (const ch of value) {
        if (ch === "{") depth++;
        if (ch === "}") depth--;
        if (depth < 0) return true;
      }
      return depth !== 0;
    });
    expect(bad).toEqual([]);
  });

  it("is written in Cyrillic, apart from names and codes", () => {
    const latin = [...own].filter(([, value]) => {
      const text = value
        .replace(/<\/?[a-z]+>/g, "")
        .replace(/\{\s*[a-zA-Z]+\s*(,\s*(plural|select|selectordinal)\s*,)?/g, "")
        .replace(/\b(one|few|many|other|zero|=\d+)\s*\{/g, "")
        .replace(LATIN_ALLOWED, "");
      return /[A-Za-z]/.test(text);
    });
    expect(latin).toEqual([]);
  });
});
