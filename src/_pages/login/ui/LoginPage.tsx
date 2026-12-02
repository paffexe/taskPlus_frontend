import { ListChecks } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { ThemeToggle } from "@/shared/ui/theme-toggle";
import { LoginForm } from "./LoginForm";

/** Login screen (TZ §4.1). Telegram Login Widget is added in a later step. */
export function LoginPage() {
  return (
    <main className="relative flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex items-center gap-2 self-center text-lg font-semibold">
          <div className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <ListChecks className="size-5" />
          </div>
          TaskPlus
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Tizimga kirish</CardTitle>
            <CardDescription>Login va parolingizni kiriting</CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
