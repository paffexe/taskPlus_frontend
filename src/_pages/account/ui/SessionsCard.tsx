"use client";

import { CircleAlert, LogOut, MonitorSmartphone } from "lucide-react";
import { ApiError } from "@/shared/api";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Spinner } from "@/shared/ui/spinner";
import { useSignOut } from "@/features/sign-out";

export function SessionsCard() {
  const signOut = useSignOut();
  const pendingScope = signOut.isPending ? signOut.variables : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sessiyalar</CardTitle>
        <CardDescription>
          Hisobingizga bir nechta qurilmadan bir vaqtda kirish mumkin.
        </CardDescription>
      </CardHeader>
      {signOut.isError ? (
        <CardContent>
          <Alert variant="destructive">
            <CircleAlert />
            <AlertDescription>
              {signOut.error instanceof ApiError
                ? "Serverda xatolik yuz berdi. Qayta urinib koʻring."
                : "Server bilan bogʻlanib boʻlmadi. Internet aloqasini tekshiring."}
            </AlertDescription>
          </Alert>
        </CardContent>
      ) : null}
      <CardFooter className="flex flex-wrap justify-end gap-2">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" disabled={signOut.isPending}>
              {pendingScope === "all-devices" ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <MonitorSmartphone data-icon="inline-start" />
              )}
              Barcha qurilmalardan chiqish
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Barcha qurilmalardan chiqilsinmi?</AlertDialogTitle>
              <AlertDialogDescription>
                Telefon, boshqa brauzerlar va shu qurilmadagi barcha sessiyalar yakunlanadi.
                Qayta kirish uchun login va parol kerak boʻladi.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => signOut.mutate("all-devices")}
              >
                Hammasidan chiqish
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <Button onClick={() => signOut.mutate("this-device")} disabled={signOut.isPending}>
          {pendingScope === "this-device" ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <LogOut data-icon="inline-start" />
          )}
          Chiqish
        </Button>
      </CardFooter>
    </Card>
  );
}
