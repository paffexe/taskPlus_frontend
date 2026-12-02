import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";

/** Login screen (TZ §4.1): login + password or Telegram Login Widget. The form comes next. */
export function LoginPage() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">TaskPlus</CardTitle>
          <CardDescription>Tizimga kirish</CardDescription>
        </CardHeader>
      </Card>
    </main>
  );
}
