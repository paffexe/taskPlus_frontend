"use client";

import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "./input-group";
import { useTranslations } from "next-intl";

type PasswordInputProps = Omit<ComponentProps<"input">, "type">;

/**
 * Password field with an eye button that shows or hides what was typed. Takes the same props
 * as `<input>` (so `{...register("password")}` works); each field keeps its own visibility.
 */
export function PasswordInput({ className, disabled, ...props }: PasswordInputProps) {
  const t = useTranslations();
  const [visible, setVisible] = useState(false);

  return (
    <InputGroup className={className} data-disabled={disabled}>
      <InputGroupInput type={visible ? "text" : "password"} disabled={disabled} {...props} />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size="icon-xs"
          aria-label={visible ? t("shared.passwordInput.parolniYashirish") : t("shared.passwordInput.parolniKorsatish")}
          aria-pressed={visible}
          disabled={disabled}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}
