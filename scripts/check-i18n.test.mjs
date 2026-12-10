import { describe, expect, it } from "vitest";
import { findUntranslated } from "./check-i18n.mjs";

const texts = (src) => findUntranslated(src, "x.tsx").map((f) => f.text);

describe("findUntranslated", () => {
  it("flags JSX text", () => {
    expect(texts("const a = <p>Yangi buyurtma</p>;")).toEqual(["Yangi buyurtma"]);
  });

  it("flags a capitalized word in a string", () => {
    expect(texts('toast.success("Saqlandi");')).toEqual(["Saqlandi"]);
  });

  it("flags a template with an Uzbek word", () => {
    expect(texts("const s = `${n} ta loyiha`;")).toHaveLength(1);
  });

  it("flags a string with an Uzbek modifier letter", () => {
    expect(texts('const s = "oʻchirish";')).toEqual(["oʻchirish"]);
  });

  it("flags a sentence that contains a slash", () => {
    expect(texts('const s = "Excel / PDF ga yuklab olish";')).toHaveLength(1);
  });

  it.each([
    ["const s = `${left} kun qoldi`;"],
    ['const s = "barcha ruxsatlar";'],
    ['const s = "mijoz arxivda, avval uni tiklang";'],
    ["const s = `${n} kun`;"],
  ])("flags lowercase Uzbek text: %s", (src) => {
    expect(texts(src)).toHaveLength(1);
  });

  it.each([
    ['const s = "username is already taken";'],
    ['const s = "useCurrentOrder: outside the order workspace";'],
    ['const s = "noopener noreferrer";'],
    ['const s = "grid items-start gap-6 lg:grid-cols-2";'],
    ['const s = "relative flex";'],
    ["const s = `${a} ${b}`;"],
    ["const s = `translate(${x}px)`;"],
    ["const s = `${id}-reason`;"],
    ["const s = `${group}.own`;"],
  ])("does not flag lowercase non-text: %s", (src) => {
    expect(texts(src)).toEqual([]);
  });

  it.each([
    ['const s = "200 belgidan oshmasin";', 1],
    ['const v = x ? "buyurtmalar" : null;', 1],
    ['const m = t("k", { value: c ? "mijozni" : "loyihani" });', 2],
    ['const a = <RoleBadge label={all ? "barchasi" : name} />;', 1],
    ['const a = <span>{gone ? " (ketgan)" : ""}</span>;', 1],
    ['const a = <Input placeholder="KK.OO.YYYY" />;', 1],
    ['const a = <Field label="F.I.Sh." />;', 1],
    ['const a = <span aria-label="dan" />;', 1],
  ])("flags text the reviewer found: %s", (src, count) => {
    expect(texts(src)).toHaveLength(count);
  });

  it.each([
    ['const v = dir === "asc" ? "desc" : "asc";'],
    ['const a = <Button variant={a ? "outline" : "ghost"} />;'],
    ['const a = <Input type="text" placeholder="" />;'],
    ['const a = <Input placeholder="+998 90 123 45 67" />;'],
    ['const a = <Badge label="shared.roles.head.label" />;'],
    ['const s = x ? "similar" : "regular";'],
    ['const a = <Alert tone={late ? "warning" : "default"} />;'],
  ])("does not flag single non-text words: %s", (src) => {
    expect(texts(src)).toEqual([]);
  });

  it("reports the line number", () => {
    expect(findUntranslated('\n\nconst s = "Saqlandi";', "x.ts")[0].line).toBe(3);
  });

  it.each([
    ['import x from "Abc";'],
    ['const a = <div className="Flex gap-2" />;'],
    ['const c = cn("Abc", x);'],
    ['const m = { "Order is closed": k };'],
    ['type T = "Yangi";'],
    ['"use client";'],
    ['if (e.key === "Enter") go();'],
    ['if (e.key === "ArrowDown") go();'],
    ['const s = "NEW";'],
    ['const tz = "Asia/Tashkent";'],
    ['const k = t("orders.list.empty");'],
    ['const k = t("transaction.transaction.uchun");'],
    ['const m = { a: "shared.roles.head.label" };'],
    ['if (error.message === "Client not found") x();'],
    ['if ("Client not found" !== m) x();'],
    ['switch (m) { case "Order not found": break; }'],
  ])("ignores %s", (src) => {
    expect(texts(src)).toEqual([]);
  });

  it("ignores a line marked with i18n-ignore", () => {
    expect(texts('// i18n-ignore\nif (m !== "Origin not allowed") x();')).toEqual([]);
  });

  it("ignores whitespace-only JSX text", () => {
    expect(texts("const a = <p>\n  {x}\n</p>;")).toEqual([]);
  });
});
