import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import messages from "../../../../messages/uz.json";
import { LanguageSwitcher } from "./LanguageSwitcher";

const render = () =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale="uz" messages={messages} timeZone="Asia/Tashkent">
      <LanguageSwitcher />
    </NextIntlClientProvider>,
  );

describe("LanguageSwitcher", () => {
  it("shows the current language even while the app has one language", () => {
    const html = render();
    expect(html).toContain("Oʻzbekcha");
    expect(html).toContain('aria-label="Tilni almashtirish"');
  });
});
