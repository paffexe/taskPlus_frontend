import { describe, expect, it } from "vitest";
import type { AuditLogView } from "@/entities/audit-log";
import { auditChanges, auditReason, displayIp, orderMove, splitChanges } from "./changes";

const row = (patch: {
  action?: string;
  entity?: string;
  oldValue?: unknown;
  newValue?: unknown;
  orderId?: number | null;
  fromOrderId?: number | null;
}) => ({
  action: "UPDATE",
  entity: "orders",
  oldValue: null,
  newValue: null,
  orderId: null,
  fromOrderId: null,
  ...patch,
}) as AuditLogView;

describe("auditChanges", () => {
  it("pairs each changed field's old and new value", () => {
    expect(
      auditChanges(row({ oldValue: { deadline: "2026-12-20" }, newValue: { deadline: "2026-12-25" } })),
    ).toEqual([{ field: "deadline", before: "2026-12-20", after: "2026-12-25" }]);
  });

  it("leaves the reason out of the field list", () => {
    const status = row({
      oldValue: { status: "NEW" },
      newValue: { status: "IN_PROGRESS", reason: "Mijoz rozi" },
    });
    expect(auditChanges(status)).toEqual([{ field: "status", before: "NEW", after: "IN_PROGRESS" }]);
    expect(auditReason(status)).toBe("Mijoz rozi");
  });

  it("keeps a field that only the old value has", () => {
    expect(auditChanges(row({ oldValue: { note: "eski" }, newValue: {} }))).toEqual([
      { field: "note", before: "eski", after: undefined },
    ]);
  });

  it("drops a field whose value did not change", () => {
    expect(
      auditChanges(
        row({ oldValue: { status: "NEW", team: [{ userId: 1 }] }, newValue: { status: "DONE", team: [{ userId: 1 }] } }),
      ),
    ).toEqual([{ field: "status", before: "NEW", after: "DONE" }]);
  });

  it("lists only the filled fields of a new object", () => {
    expect(
      auditChanges(row({ action: "CREATE", newValue: { moduleName: "CRM", note: null, workType: "" } })),
    ).toEqual([{ field: "moduleName", before: undefined, after: "CRM" }]);
  });

  it("shows a deleted row without its bookkeeping columns", () => {
    expect(
      auditChanges(
        row({
          action: "DELETE",
          oldValue: {
            id: 4,
            name: "Backend",
            nameKey: "backend",
            createdAt: "2026-12-01T10:00:00.000Z",
            updatedAt: "2026-12-01T10:00:00.000Z",
            createdBy: 1,
            updatedBy: 1,
            deletedAt: "2026-12-02T10:00:00.000Z",
            deletedBy: 1,
            note: null,
          },
        }),
      ),
    ).toEqual([{ field: "name", before: "Backend", after: undefined }]);
  });

  it("reads a deleted planned payment from its row", () => {
    expect(
      auditChanges(
        row({
          action: "DELETE",
          entity: "scheduled_payments",
          oldValue: { row: { id: 9, amount: "500", stage: "FINAL" }, dueChanges: [], links: [] },
        }),
      ),
    ).toEqual([
      { field: "amount", before: "500", after: undefined },
      { field: "stage", before: "FINAL", after: undefined },
    ]);
  });

  it("leaves out a sign-in's method, which is always the password", () => {
    expect(
      auditChanges(row({ action: "LOGIN", entity: "sessions", newValue: { username: "ali", method: "password" } })),
    ).toEqual([{ field: "username", before: undefined, after: "ali" }]);
  });

  it("lists nothing for a seed run: its details are for developers", () => {
    expect(
      auditChanges(row({ action: "SEED", entity: "seed_runs", newValue: { cwd: "D:\\backend", pid: 1 } })),
    ).toEqual([]);
  });

  it("leaves bookkeeping out of a new object too", () => {
    expect(
      auditChanges(
        row({
          action: "CREATE",
          entity: "permissions",
          newValue: { id: 89, key: "shares.manage", seedRunId: "7939f0ef", createdAt: "2026-12-04T10:59:00.000Z" },
        }),
      ),
    ).toEqual([{ field: "key", before: undefined, after: "shares.manage" }]);
  });

  it("leaves out the history a deleted object carried", () => {
    expect(
      auditChanges(
        row({
          action: "DELETE",
          entity: "change_requests",
          oldValue: { title: "Login", history: [{ id: 11 }], managerChanges: [{ id: 4 }] },
        }),
      ),
    ).toEqual([{ field: "title", before: "Login", after: undefined }]);
  });

  it("leaves out a list that changed nothing", () => {
    expect(
      auditChanges(
        row({
          entity: "users",
          newValue: {
            roles: { added: ["manager"], removed: [] },
            permissions: { added: [], removed: [] },
          },
        }),
      ),
    ).toEqual([{ field: "roles", before: undefined, after: { added: ["manager"], removed: [] } }]);
  });

  it("has nothing to list for a row without values", () => {
    expect(auditChanges(row({ action: "ARCHIVE" }))).toEqual([]);
    expect(auditReason(row({ action: "ARCHIVE" }))).toBeNull();
  });
});

describe("orderMove", () => {
  it("is null for a row that moved nothing", () => {
    expect(orderMove(row({ orderId: 5 }))).toBeNull();
  });

  it("names both orders of a moved payment", () => {
    expect(orderMove(row({ orderId: 7, fromOrderId: 5 }))).toEqual({ from: 5, to: 7 });
  });

  it("has no new order for an expense taken off its order", () => {
    expect(orderMove(row({ orderId: null, fromOrderId: 5 }))).toEqual({ from: 5, to: null });
  });
});

describe("displayIp", () => {
  it("shows an IPv4 address without its IPv6 wrapping", () => {
    expect(displayIp("::ffff:192.168.1.109")).toBe("192.168.1.109");
    expect(displayIp("2001:db8::1")).toBe("2001:db8::1");
  });
});

describe("splitChanges", () => {
  const changes = (...fields: string[]) =>
    fields.map((field) => ({ field, before: undefined, after: "x" }));
  const fields = (list: { field: string }[]) => list.map((change) => change.field);

  it("shows a short list whole", () => {
    const split = splitChanges(changes("note", "phone", "position", "department"));
    expect(fields(split.shown)).toEqual(["note", "phone", "position", "department"]);
    expect(split.more).toEqual([]);
  });

  it("shows the three most important fields of a long list, in their own order", () => {
    const split = splitChanges(
      changes(
        "projectId",
        "serviceId",
        "workType",
        "moduleName",
        "note",
        "agreedAmount",
        "currency",
        "status",
        "managerId",
        "soldById",
      ),
    );
    expect(fields(split.shown)).toEqual(["moduleName", "agreedAmount", "status"]);
    expect(fields(split.more)).toEqual([
      "projectId",
      "serviceId",
      "workType",
      "note",
      "currency",
      "managerId",
      "soldById",
    ]);
  });

  it("fills up with the first fields when few are important", () => {
    const split = splitChanges(changes("cwd", "pid", "title", "host", "user"));
    expect(fields(split.shown)).toEqual(["cwd", "pid", "title"]);
    expect(fields(split.more)).toEqual(["host", "user"]);
  });
});
