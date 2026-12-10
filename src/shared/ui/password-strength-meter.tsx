import { cn } from "@/shared/lib/cn";
import {
  PASSWORD_MIN_LENGTH,
  translateWeakPasswordMessage,
  type PasswordScore,
  type PasswordStrength,
} from "@/shared/lib/password-strength";
import { useTranslations } from "next-intl";
import type { MessageKey } from "@/shared/i18n";

const levels: Record<PasswordScore, { label: MessageKey; bars: number; color: string }> = {
  0: { label: "shared.passwordStrengthMeter.levels.veryWeak", bars: 1, color: "bg-destructive" },
  1: { label: "shared.passwordStrengthMeter.levels.weak", bars: 1, color: "bg-destructive" },
  2: { label: "shared.passwordStrengthMeter.levels.fair", bars: 2, color: "bg-warning" },
  3: { label: "shared.passwordStrengthMeter.levels.good", bars: 3, color: "bg-success" },
  4: { label: "shared.passwordStrengthMeter.levels.strong", bars: 4, color: "bg-success" },
};

type PasswordStrengthMeterProps = {
  /** `null` while the checker is loading. */
  strength: PasswordStrength | null;
  length: number;
};

/** Four-bar strength meter with the level and, for a weak password, the reason. */
export function PasswordStrengthMeter({ strength, length }: PasswordStrengthMeterProps) {
  const t = useTranslations();
  const level = strength ? levels[strength.score] : null;
  const hint =
    length < PASSWORD_MIN_LENGTH
      ? t("shared.passwordStrengthMeter.minLength", { min: PASSWORD_MIN_LENGTH })
      : strength?.weakMessage
        ? translateWeakPasswordMessage(t, strength.weakMessage)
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
          {level ? t(level.label) : t("shared.passwordStrengthMeter.tekshirilmoqda")}
        </span>
      </div>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      <span className="sr-only">{t("shared.passwordStrengthMeter.parolDarajasi", {
          value: level ? t(level.label) : t("shared.passwordStrengthMeter.checkingLower"),
        })}</span>
    </div>
  );
}
