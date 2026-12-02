/**
 * Signals from the API client to whoever owns the session state (the app layer).
 * - "expired": refresh failed with 401 → clear the session and go to the login page.
 * - "forbidden": a request got 403 → permissions may have changed, re-fetch /auth/me.
 */
export type SessionEvent = "expired" | "forbidden";

type Listener = (event: SessionEvent) => void;

const listeners = new Set<Listener>();

export function onSessionEvent(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitSessionEvent(event: SessionEvent): void {
  listeners.forEach((listener) => listener(event));
}
