import { cn } from "@/shared/lib/cn";
import type { PasswordScore, PasswordStrength } from "../lib/password-strength";
import { translateWeakPasswordMessage } from "../model/account-error";
import { PASSWORD_MIN_LENGTH } from "../model/credentials-form";

const levels: Record<PasswordScore, { label: string; bars: number; color: string }> = {
  0: { label: "Juda oddiy", bars: 1, color: "bg-destructive" },
  1: { label: "Oddiy", bars: 1, color: "bg-destructive" },
  2: { label: "Oʻrtacha", bars: 2, color: "bg-warning" },
  3: { label: "Yaxshi", bars: 3, color: "bg-success" },
  4: { label: "Kuchli", bars: 4, color: "bg-success" },
};

type PasswordStrengthMeterProps = {
  /** `null` while the checker is loading. */
  strength: PasswordStrength | null;
  length: number;
};

/** Four-bar strength meter with the level and, for a weak password, the reason. */
export function PasswordStrengthMeter({ strength, length }: PasswordStrengthMeterProps) {
  const level = strength ? levels[strength.score] : null;
  const hint =
    length < PASSWORD_MIN_LENGTH
      ? `Kamida ${PASSWORD_MIN_LENGTH} ta belgi`
      : strength?.weakMessage
        ? translateWeakPasswordMessage(strength.weakMessage)
        : null;

  return (
    <div className="flex flex-col gap-1.5" aria-live="polite">
      <div className="flex items-center gap-3">
        <div className="grid flex-1 grid-cols-4 gap-1" aria-hidden>
          {[1, 2, 3, 4].map((bar) => (
            <div
              key={bar}
              className={cn(
                "h-1.5 rounded-full bg-muted-foreground/20 transition-colors",
                level && bar <= level.bars && level.color,
              )}
            />
          ))}
        </div>
        <span className="w-20 shrink-0 text-right text-xs font-medium text-muted-foreground">
          {level ? level.label : "Tekshirilmoqda…"}
        </span>
      </div>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      <span className="sr-only">Parol darajasi: {level?.label ?? "tekshirilmoqda"}</span>
    </div>
  );
}
