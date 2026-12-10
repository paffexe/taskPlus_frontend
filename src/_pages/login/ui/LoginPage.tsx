import { ListChecks } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { LanguageSwitcher } from "@/features/switch-language";
import { ThemeToggle } from "@/shared/ui/theme-toggle";
import { LoginForm } from "./LoginForm";
import { useTranslations } from "next-intl";

/** Login screen (TZ §4.1). Telegram Login Widget is added in a later step. */
export function LoginPage() {
  const t = useTranslations();
  return (
    <main className="relative flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <LanguageSwitcher />
        <ThemeToggle />
      </div>

      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex items-center gap-2 self-center text-lg font-semibold">
          <div className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <ListChecks className="size-5" />
          </div>
          {t("common.taskplus")}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">{t("login.loginPage.tizimgaKirish")}</CardTitle>
            <CardDescription>{t("login.loginPage.loginVaParolingizniKiriting")}</CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
