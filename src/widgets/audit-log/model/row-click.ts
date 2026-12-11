/** Controls inside a row keep their own click: following a link, opening the object's history. */
const CONTROLS = "a, button, input, select, textarea, [role='button']";

/**
 * Whether a click on an audit row should open or close its folded fields: anywhere on the
 * row, except on a control in it, or when the click ended a text selection (someone copying
 * an IP or a value).
 */
export function rowClickToggles(
  target: { closest: (selector: string) => unknown } | null,
  selectedText: string,
): boolean {
  if (!target || typeof target.closest !== "function") return false;
  if (selectedText) return false;
  return !target.closest(CONTROLS);
}
