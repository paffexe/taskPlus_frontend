import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import uz from "../../../../messages/uz.json";
import type { Translator } from "@/shared/i18n";
import { auditFieldLabel, changeCurrencies, formatAuditValue, type FormatContext } from "./format";

const t = createTranslator({ locale: "uz", messages: uz }) as unknown as Translator;

const ctx = (patch: Partial<FormatContext> = {}): FormatContext => ({
  t,
  entity: "orders",
  currency: null,
  employeeName: (id) => ({ 3: "Ali Valiyev", 4: "Vali Aliyev" })[id],
  partName: (id) => ({ 1: "Backend", 2: "Frontend" })[id],
  ...patch,
});

describe("auditFieldLabel", () => {
  it("names a known field in the user's language", () => {
    expect(auditFieldLabel(t, "deadline")).toBe("Muddat");
    expect(auditFieldLabel(t, "managerId")).toBe("Masʼul menejer");
  });

  it("names a field by what it means for that object", () => {
    expect(auditFieldLabel(t, "position", "users")).toBe("Lavozim");
    expect(auditFieldLabel(t, "position", "project_statuses")).toBe("Tartib");
  });

  it("names the employee access fields", () => {
    expect(auditFieldLabel(t, "roles")).toBe("Rollar");
    expect(auditFieldLabel(t, "cancelledAt")).toBe("Bekor qilingan vaqt");
  });

  it("shows an unknown field by its API name", () => {
    expect(auditFieldLabel(t, "somethingNew")).toBe("somethingNew");
  });
});

describe("formatAuditValue", () => {
  it("shows a missing value as a dash", () => {
    expect(formatAuditValue("note", null, ctx())).toBe("—");
    expect(formatAuditValue("note", undefined, ctx())).toBe("—");
    expect(formatAuditValue("note", "", ctx())).toBe("—");
  });

  it("writes dates the way the app does", () => {
    expect(formatAuditValue("deadline", "2026-12-25", ctx())).toBe("25.12.2026");
    expect(formatAuditValue("paidAt", "2026-12-10T07:30:00.000Z", ctx())).toBe("10.12.2026 12:30");
  });

  it("keeps a date-only column a date when a whole row saved it as a moment", () => {
    expect(formatAuditValue("receivedOn", "2026-12-09T00:00:00.000Z", ctx())).toBe("09.12.2026");
  });

  it("says which roles were added and removed", () => {
    expect(
      formatAuditValue("roles", { added: ["manager"], removed: [] }, ctx({ entity: "users" })),
    ).toBe(`Qoʻshildi: ${t("shared.roles.manager.label")}`);
    expect(
      formatAuditValue("permissions", { added: [], removed: [] }, ctx({ entity: "users" })),
    ).toBe("—");
  });

  it("names permissions instead of showing their keys", () => {
    expect(formatAuditValue("extraPermissions", ["audit_logs.read"], ctx({ entity: "users" }))).toBe(
      t("shared.permissionLabels.full.auditLogsRead"),
    );
  });

  it("names roles and permissions given as plain lists", () => {
    expect(formatAuditValue("roles", ["manager"], ctx({ entity: "users" }))).toBe(
      t("shared.roles.manager.label"),
    );
    expect(formatAuditValue("permissions", ["audit_logs.read"], ctx({ entity: "roles" }))).toBe(
      t("shared.permissionLabels.full.auditLogsRead"),
    );
  });

  it("names a permission or role by its key", () => {
    expect(formatAuditValue("key", "audit_logs.read", ctx({ entity: "permissions" }))).toBe(
      t("shared.permissionLabels.full.auditLogsRead"),
    );
    expect(formatAuditValue("key", "manager", ctx({ entity: "roles" }))).toBe(
      t("shared.roles.manager.label"),
    );
    expect(formatAuditValue("key", "custom", ctx({ entity: "roles" }))).toBe("custom");
  });

  it("says what happened to a website login", () => {
    expect(formatAuditValue("login", "set", ctx({ entity: "users" }))).toBe("Berildi");
    expect(formatAuditValue("login", "removed", ctx({ entity: "users" }))).toBe("Olib tashlandi");
  });

  it("names employees, and numbers the ones it can't find", () => {
    expect(formatAuditValue("managerId", 3, ctx())).toBe("Ali Valiyev");
    expect(formatAuditValue("soldById", 9, ctx())).toBe("Xodim #9");
  });

  // No-break spaces, as formatMoney writes money everywhere in the app.
  it("puts the currency next to money", () => {
    expect(formatAuditValue("amount", "5000000", ctx({ currency: "UZS" }))).toBe("5\u00a0000\u00a0000\u00a0UZS");
    expect(formatAuditValue("amount", "-500", ctx({ currency: "USD" }))).toBe("-500\u00a0USD");
    expect(formatAuditValue("agreedAmount", "1500", ctx())).toBe("1\u00a0500");
  });

  it("labels each object type's own statuses", () => {
    expect(formatAuditValue("status", "DELIVERED", ctx())).toBe("Topshirildi");
    expect(formatAuditValue("status", "APPROVED", ctx({ entity: "transactions" }))).toBe(
      t("transaction.status.APPROVED"),
    );
    expect(formatAuditValue("status", "SOMETHING", ctx())).toBe("SOMETHING");
  });

  it("lists the team with each person's parts", () => {
    expect(
      formatAuditValue(
        "team",
        [
          { userId: 3, partIds: [1, 2] },
          { userId: 4, partIds: [] },
        ],
        ctx(),
      ),
    ).toBe("Ali Valiyev (Backend, Frontend); Vali Aliyev");
  });

  it("shows a planned payment's due rule in words", () => {
    expect(
      formatAuditValue("due", { kind: "DATE", dueOn: "2026-12-30", afterAcceptanceDays: null }, ctx()),
    ).toBe("30.12.2026");
  });

  it("shows other ids with a number sign", () => {
    expect(formatAuditValue("clientId", 12, ctx())).toBe("#12");
  });

  it("says yes or no for a flag", () => {
    expect(formatAuditValue("isDefault", true, ctx())).toBe("Ha");
    expect(formatAuditValue("isDefault", false, ctx())).toBe("Yoʻq");
  });
});

describe("changeCurrencies", () => {
  it("gives old money its old currency when the currency changed", () => {
    expect(
      changeCurrencies({ oldValue: { currency: "UZS" }, newValue: { currency: "USD" } }),
    ).toEqual({ before: "UZS", after: "USD" });
  });

  it("uses the one currency the row has for both sides", () => {
    expect(changeCurrencies({ oldValue: { amount: "1" }, newValue: { currency: "USD" } })).toEqual({
      before: "USD",
      after: "USD",
    });
    expect(changeCurrencies({ oldValue: { row: { currency: "UZS" } }, newValue: null })).toEqual({
      before: "UZS",
      after: "UZS",
    });
  });

  it("has none for a row without a known currency", () => {
    expect(changeCurrencies({ oldValue: null, newValue: { currency: "EUR" } })).toEqual({
      before: null,
      after: null,
    });
  });
});
