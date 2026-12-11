import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import uz from "../../../../messages/uz.json";
import type { AuditLogView } from "@/entities/audit-log";
import { AuditChangeColumns, AuditEntryList, type AuditListContext } from "./AuditEntryList";

const entry = (patch: Partial<AuditLogView>): AuditLogView => ({
  id: 1,
  createdAt: "2026-12-10T07:30:00.000Z",
  actorId: 3,
  actor: { id: 3, fullName: "Ali Valiyev", active: true },
  action: "UPDATE",
  entity: "orders",
  entityId: 5,
  orderId: 5,
  fromOrderId: null,
  oldValue: null,
  newValue: null,
  source: "WEB",
  ip: null,
  userAgent: null,
  ...patch,
});

const render = (entries: AuditLogView[], context: AuditListContext) =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <NextIntlClientProvider locale="uz" messages={uz} timeZone="Asia/Tashkent">
        <AuditEntryList entries={entries} context={context} />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

const cells = (html: string) =>
  [...html.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((match) => text(match[1]!));

describe("AuditEntryList", () => {
  it("lays the rows out as a table: when, who, what, which object, what changed", () => {
    const html = render(
      [entry({ oldValue: { status: "NEW" }, newValue: { status: "IN_PROGRESS" }, source: "BOT" })],
      { kind: "log" },
    );
    expect(html).toContain("<table");
    const [time, actor, action, object, changes, toggle, ...rest] = cells(html).slice(6);
    expect(cells(html).slice(0, 6)).toEqual(["Vaqt", "Kim", "Amal", "Obyekt", "Oʻzgarishlar", "Tafsilotlar"]);
    expect(time).toMatch(/10\.12\.2026/);
    expect(actor).toBe("Ali Valiyev Telegram bot");
    expect(action).toBe("Oʻzgartirildi");
    expect(object).toBe("Buyurtma #5");
    expect(changes).toBe("Holat Yangi Jarayonda");
    // One short change is whole on the line: nothing to open.
    expect(toggle).toBe("");
    expect(rest).toEqual([]);
  });

  it("shows who changed what, from what to what", () => {
    const html = render(
      [
        entry({
          oldValue: { managerId: 3 },
          newValue: { managerId: 4, reason: "Taʼtilga chiqdi" },
          actor: { id: 4, fullName: "Vali Aliyev", active: false },
          actorId: 4,
        }),
      ],
      { kind: "order", orderId: 5 },
    );
    expect(text(html)).toContain("Oʻzgartirildi Buyurtma #5");
    expect(text(html)).toContain("Vali Aliyev (ketgan)");
    // #3 isn't loaded here; #4 is known from the row's actor.
    expect(text(html)).toContain("Masʼul menejer Xodim #3 Vali Aliyev");
    expect(text(html)).toContain("Sabab Taʼtilga chiqdi");
    expect(html).toContain('aria-expanded="false"');
  });

  it("says a payment left this order, in the order it left", () => {
    const moved = entry({ entity: "transactions", entityId: 12, orderId: 7, fromOrderId: 5 });
    expect(text(render([moved], { kind: "order", orderId: 5 }))).toContain(
      "Boshqa buyurtmaga koʻchirildi: #7",
    );
    expect(text(render([moved], { kind: "order", orderId: 7 }))).toContain(
      "Boshqa buyurtmadan koʻchirildi: #5",
    );
  });

  it("says an expense was taken off the order", () => {
    const takenOff = entry({ entity: "transactions", entityId: 12, orderId: null, fromOrderId: 5 });
    expect(text(render([takenOff], { kind: "order", orderId: 5 }))).toContain(
      "Buyurtmadan olib tashlandi va umumiy xarajat boʻldi",
    );
  });

  it("names both orders of a move in the whole log", () => {
    const moved = entry({ entity: "transactions", entityId: 12, orderId: 7, fromOrderId: 5 });
    const html = render([moved], { kind: "log" });
    expect(text(html)).toContain("Koʻchirildi: #5 buyurtmadan #7 buyurtmaga");
    expect(html).toContain('href="/orders/5"');
    expect(html).toContain('href="/orders/7"');
  });

  it("links a payment row to its order in the whole log", () => {
    const html = render([entry({ entity: "transactions", entityId: 12 })], { kind: "log" });
    expect(text(html)).toContain("Buyurtma: #5");
    expect(html).toContain('href="/transactions/12"');
  });

  it("calls a row without an actor the system's", () => {
    const html = render(
      [entry({ actorId: null, actor: null, action: "LOGIN_FAILED", entity: "users", entityId: null, newValue: { username: "ali", reason: "wrong_password" } })],
      { kind: "log" },
    );
    expect(text(html)).toContain("Tizim");
    expect(text(html)).toContain("Sabab Parol notoʻgʻri");
  });

  it("keeps a long row on one line: its important fields and how many there are", () => {
    const html = render(
      [
        entry({
          action: "CREATE",
          newValue: {
            moduleName: "Kanban",
            workType: "NEW_MODULE",
            note: "Izoh matni",
            agreedAt: "2026-12-07",
            deadline: "2026-12-20",
            status: "NEW",
          },
        }),
      ],
      { kind: "log" },
    );
    expect(text(html)).toContain("Modul yoki ish nomi Kanban Muddat 20.12.2026 Holat Yangi 6 ta maydon");
    // The rest waits in the closed drawer.
    expect(text(html)).not.toContain("Izoh matni");
    expect(html).toContain('aria-expanded="false"');
  });

  it("spreads every field of a row into its own little column in the drawer", () => {
    const html = renderToStaticMarkup(
      <NextIntlClientProvider locale="uz" messages={uz} timeZone="Asia/Tashkent">
        <AuditChangeColumns
          entry={entry({
            entity: "scheduled_payments",
            oldValue: { note: "Mijoz kanban doskasini soʻradi", amount: "800000" },
            newValue: { note: "Mijoz kanban va jadval koʻrinishini soʻradi", amount: "900000", reason: "Kelishildi" },
          })}
          names={{ employeeName: () => undefined, partName: () => undefined }}
        />
      </NextIntlClientProvider>,
    );
    const columns = [...html.matchAll(/data-slot="audit-column"[^>]*>([\s\S]*?)<\/div>/g)];
    expect(columns).toHaveLength(2);
    // A long change takes the whole width.
    expect(columns[0]![0]).toContain("col-span-full");
    expect(columns[1]![0]).not.toContain("col-span-full");
    expect(text(html)).toContain("Sabab: Kelishildi");
  });
});
