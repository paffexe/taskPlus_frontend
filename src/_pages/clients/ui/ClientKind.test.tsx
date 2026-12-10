import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import ru from "../../../../messages/ru.json";
import { ClientKind } from "./ClientKind";

// Russian names the branch before the company: the label must be one message.
const messages = ru;

const render = (parent: { id: number; name: string } | null) =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale="ru" messages={messages} timeZone="Asia/Tashkent">
      <ClientKind parent={parent} />
    </NextIntlClientProvider>,
  );

describe("ClientKind", () => {
  it("puts the linked company where the language wants it", () => {
    const html = render({ id: 4, name: "ZeroSoft" });
    expect(html.replace(/<[^>]+>/g, "")).toBe("Филиал ZeroSoft");
    expect(html).toMatch(/<a [^>]*href="\/clients\/4"[^>]*>ZeroSoft<\/a>/);
  });

  it("says head company when there is no parent", () => {
    expect(render(null)).toBe("Головная компания");
  });
});
