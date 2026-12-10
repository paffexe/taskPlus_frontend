import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Geist, Geist_Mono } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { locale } from "next/root-params";
import { Providers } from "@/_app/providers";
import { routing } from "@/shared/i18n";
import "@/_app/styles/globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin", "latin-ext", "cyrillic"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    // i18n-ignore
    title: { default: "TaskPlus", template: "%s · TaskPlus" },
    description: t("app.metadata.description"),
  };
}

/** Every page is prebuilt once per language (the proxy picks one from the cookie). */
export function generateStaticParams() {
  return routing.locales.map((value) => ({ locale: value }));
}

export default async function RootLayout({ children }: LayoutProps<"/[locale]">) {
  return (
    <html
      lang={await locale()}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <NextIntlClientProvider>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
