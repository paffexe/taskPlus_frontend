import { useState } from "react";

/**
 * Counts how many times the dialog has opened: used as the form's key, so every opening
 * starts from fresh values. (Radix keeps the content mounted when the page is hidden by a
 * navigation before its closing animation ends; the old values would come back otherwise.)
 */
export function useOpenCount(open: boolean): number {
  const [count, setCount] = useState(open ? 1 : 0);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setCount(count + 1);
  }
  return count;
}
