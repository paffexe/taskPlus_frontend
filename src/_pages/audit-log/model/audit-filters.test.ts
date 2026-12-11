import { describe, expect, it } from "vitest";
import {
  defaultAuditFilters,
  hasActiveAuditFilters,
  parseAuditFilters,
  serializeAuditFilters,
  toListParams,
} from "./audit-filters";

const parse = (query: string) => parseAuditFilters(new URLSearchParams(query));

describe("parseAuditFilters", () => {
  it("reads every filter from the URL", () => {
    expect(
      parse("from=2026-12-01&to=2026-12-10&actor=3&object=orders&id=5&action=UPDATE&page=2"),
    ).toEqual({
      from: "2026-12-01",
      to: "2026-12-10",
      actorId: 3,
      entity: "orders",
      entityId: 5,
      action: "UPDATE",
      page: 2,
    });
  });

  it("drops anything it doesn't know", () => {
    expect(parse("from=yesterday&actor=abc&object=planets&action=FLY&page=-1")).toEqual(
      defaultAuditFilters,
    );
  });

  it("drops an object id without its object type", () => {
    expect(parse("id=5").entityId).toBeNull();
  });
});

describe("serializeAuditFilters", () => {
  it("writes only what differs from the defaults", () => {
    expect(serializeAuditFilters(defaultAuditFilters)).toBe("");
    expect(
      serializeAuditFilters({ ...defaultAuditFilters, entity: "transactions", entityId: 12, page: 3 }),
    ).toBe("object=transactions&id=12&page=3");
  });

  it("reads back what it wrote", () => {
    const filters = parse("from=2026-12-01&actor=3&object=orders&id=5&action=DELETE&page=2");
    expect(parse(serializeAuditFilters(filters))).toEqual(filters);
  });
});

describe("hasActiveAuditFilters", () => {
  it("ignores the page", () => {
    expect(hasActiveAuditFilters({ ...defaultAuditFilters, page: 4 })).toBe(false);
    expect(hasActiveAuditFilters({ ...defaultAuditFilters, action: "LOGIN" })).toBe(true);
  });
});

describe("toListParams", () => {
  it("asks for one object's history only together with its type", () => {
    expect(toListParams({ ...defaultAuditFilters, entity: "orders", entityId: 5 })).toMatchObject({
      entity: "orders",
      entityId: 5,
      page: 1,
    });
  });
});
