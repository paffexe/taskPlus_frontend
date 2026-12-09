"use client";

import { createContext, useContext } from "react";
import type { RequestCard } from "@/entities/change-request";

/** The request the workspace loaded, for its tabs (each tab is its own route). */
export const RequestContext = createContext<RequestCard | null>(null);

/** Only inside the request workspace layout, which renders tabs once the request is loaded. */
export function useCurrentRequest(): RequestCard {
  const request = useContext(RequestContext);
  if (!request) throw new Error("useCurrentRequest: outside the request workspace");
  return request;
}
