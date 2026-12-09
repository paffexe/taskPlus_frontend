"use client";

import { createContext, useContext } from "react";
import type { PlannedCard } from "@/entities/scheduled-payment";

/** The planned payment the workspace loaded, for its tabs (each tab is its own route). */
export const PlannedContext = createContext<PlannedCard | null>(null);

/** Only inside the planned payment workspace, which renders tabs once it is loaded. */
export function useCurrentPlanned(): PlannedCard {
  const planned = useContext(PlannedContext);
  if (!planned) throw new Error("useCurrentPlanned: outside the planned payment workspace");
  return planned;
}
