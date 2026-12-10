import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import ru from "../../../../messages/ru.json";
import { PaymentSplit } from "./PaymentSplit";

// Russian ends the sentence after the link: the note must come from one message, not pieces.
const messages = ru;

const render = (orderId: number | null) =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale="ru" messages={messages} timeZone="Asia/Tashkent">
      <PaymentSplit split={{ shares: [], shareNote: "CURRENCY_MISMATCH", shareWarning: null }} currency="UZS" orderId={orderId} />
    </NextIntlClientProvider>,
  );

const text = (html: string) => html.replace(/<[^>]+>/g, "");
const SENTENCE = "Доля менеджера в другой валюте. Перед подтверждением задайте долю заказа.";

describe("PaymentSplit currency note", () => {
  it("reads as one sentence with the order link inside it", () => {
    const html = render(7);
    expect(text(html)).toBe(SENTENCE);
    expect(html).toMatch(/<a [^>]*href="\/orders\/7"[^>]*>долю заказа<\/a>/);
  });

  it("has no link when there is no order", () => {
    const html = render(null);
    expect(text(html)).toBe(SENTENCE);
    expect(html).not.toContain("<a ");
  });
});
