import { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  loadPasswordStrengthChecker,
  type PasswordStrength,
  type PasswordStrengthChecker,
} from "./password-strength";

/**
 * Strength of `password` while the user types. Starts loading the checker when the first
 * character is typed; `null` while the field is empty or the checker is still loading.
 */
export function usePasswordStrength(
  password: string,
  userInputs: readonly (string | null | undefined)[],
): PasswordStrength | null {
  const [checker, setChecker] = useState<PasswordStrengthChecker | null>(null);
  const deferredPassword = useDeferredValue(password);
  const shouldLoad = password !== "";

  useEffect(() => {
    if (!shouldLoad || checker) return;
    let cancelled = false;
    loadPasswordStrengthChecker()
      .then((loaded) => {
        if (!cancelled) setChecker(() => loaded);
      })
      // Without the meter the backend still validates the password on save.
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [shouldLoad, checker]);

  const inputsKey = userInputs.join("\n");
  return useMemo(
    () => (checker && deferredPassword ? checker(deferredPassword, inputsKey.split("\n")) : null),
    [checker, deferredPassword, inputsKey],
  );
}
